const API_URL =
  "https://archive-api.open-meteo.com/v1/archive";

const START_YEAR = 2015;
const END_YEAR = 2025;

const CACHE_TIME = 6 * 60 * 60 * 1000;
const STORAGE_PREFIX = "climatelens_history_v2_";

const cache = new Map();
const pending = new Map();

let blockedUntil = 0;
let queue = Promise.resolve();

function createAbortError() {
  return new DOMException(
    "Request cancelled",
    "AbortError"
  );
}

function getCoordinates(city) {
  const latitude = Number(
    city?.latitude ?? city?.lat
  );

  const longitude = Number(
    city?.longitude ?? city?.lon
  );

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error("Invalid city coordinates.");
  }

  return { latitude, longitude };
}

function getKey(city) {
  const { latitude, longitude } =
    getCoordinates(city);

  return `${latitude.toFixed(3)}_${longitude.toFixed(3)}`;
}

function readCache(key) {
  if (cache.has(key)) {
    return cache.get(key);
  }

  try {
    const raw = sessionStorage.getItem(
      STORAGE_PREFIX + key
    );

    if (!raw) return null;

    const entry = JSON.parse(raw);

    if (
      !entry ||
      !Number.isFinite(entry.timestamp) ||
      !Array.isArray(entry.data?.daily) ||
      !Array.isArray(entry.data?.annual)
    ) {
      return null;
    }

    cache.set(key, entry);

    return entry;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  const entry = {
    timestamp: Date.now(),
    data,
  };

  cache.set(key, entry);

  try {
    sessionStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify(entry)
    );
  } catch {
    // Continue using memory cache if storage is full.
  }
}

function isFresh(entry) {
  return (
    entry &&
    Date.now() - entry.timestamp < CACHE_TIME
  );
}

function average(values) {
  if (!values.length) return null;

  return (
    values.reduce(
      (sum, value) => sum + value,
      0
    ) / values.length
  );
}

function getRetryDelay(response) {
  const value = response.headers.get("Retry-After");

  if (!value) return 60_000;

  const seconds = Number(value);

  if (
    Number.isFinite(seconds) &&
    seconds > 0
  ) {
    return seconds * 1000;
  }

  const date = Date.parse(value);

  if (Number.isFinite(date)) {
    return Math.max(
      60_000,
      date - Date.now()
    );
  }

  return 60_000;
}

function rateLimitError() {
  const remaining = Math.max(
    1,
    Math.ceil(
      (blockedUntil - Date.now()) / 1000
    )
  );

  return new Error(
    `Climate data provider is temporarily busy. Please wait at least ${remaining} seconds before using Refresh data.`
  );
}

function parseHistory(json) {
  const dates = json.daily?.time;
  const means =
    json.daily?.temperature_2m_mean;
  const maximums =
    json.daily?.temperature_2m_max;
  const minimums =
    json.daily?.temperature_2m_min;

  if (
    !Array.isArray(dates) ||
    !Array.isArray(means)
  ) {
    throw new Error(
      "Historical climate records are unavailable."
    );
  }

  const daily = [];
  const grouped = new Map();

  for (
    let index = 0;
    index < dates.length;
    index++
  ) {
    const date = dates[index];
    const year = Number(date.slice(0, 4));

    const mean = means[index];
    const maximum = maximums?.[index];
    const minimum = minimums?.[index];

    daily.push({
      date,
      year,
      mean,
      maximum,
      minimum,
    });

    if (!Number.isFinite(mean)) continue;

    if (!grouped.has(year)) {
      grouped.set(year, {
        total: 0,
        count: 0,
      });
    }

    const record = grouped.get(year);

    record.total += mean;
    record.count++;
  }

  const annual = Array.from(
    grouped.entries()
  )
    .map(([year, record]) => ({
      year,
      temperature:
        record.total / record.count,
    }))
    .filter((item) =>
      Number.isFinite(item.temperature)
    )
    .sort((a, b) => a.year - b.year);

  if (annual.length < 2) {
    throw new Error(
      "Not enough historical temperature records."
    );
  }

  return {
    daily,
    annual,
  };
}

async function requestHistory(city, key) {
  if (Date.now() < blockedUntil) {
    throw rateLimitError();
  }

  const { latitude, longitude } =
    getCoordinates(city);

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),

    start_date: `${START_YEAR}-01-01`,
    end_date: `${END_YEAR}-12-31`,

    daily: [
      "temperature_2m_mean",
      "temperature_2m_max",
      "temperature_2m_min",
    ].join(","),

    timezone: "auto",
  });

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    20_000
  );

  try {
    const response = await fetch(
      `${API_URL}?${params}`,
      {
        signal: controller.signal,
      }
    );

    if (response.status === 429) {
      blockedUntil = Math.max(
        blockedUntil,
        Date.now() + getRetryDelay(response)
      );

      throw rateLimitError();
    }

    if (!response.ok) {
      throw new Error(
        `Unable to load ${city.name} historical climate data.`
      );
    }

    const json = await response.json();

    const data = parseHistory(json);

    writeCache(key, data);

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Climate data request timed out. Please use Refresh data later."
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        "Unable to connect to the climate data provider. Check your internet connection."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function subscribe(promise, signal) {
  if (!signal) return promise;

  if (signal.aborted) {
    return Promise.reject(
      createAbortError()
    );
  }

  return new Promise((resolve, reject) => {
    function cleanup() {
      signal.removeEventListener(
        "abort",
        handleAbort
      );
    }

    function handleAbort() {
      cleanup();
      reject(createAbortError());
    }

    signal.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

    promise.then(
      (data) => {
        cleanup();
        resolve(data);
      },

      (error) => {
        cleanup();
        reject(error);
      }
    );
  });
}

export function getHistoricalClimate(
  city,
  signal,
  options = {}
) {
  const { force = false } = options;

  if (signal?.aborted) {
    return Promise.reject(
      createAbortError()
    );
  }

  const key = getKey(city);

  // Always join an existing request first.
  // This prevents duplicate forced refreshes.
  if (pending.has(key)) {
    return subscribe(
      pending.get(key),
      signal
    );
  }

  const cached = readCache(key);

  if (!force && isFresh(cached)) {
    return subscribe(
      Promise.resolve(cached.data),
      signal
    );
  }

  // Only one network request at a time.
  const task = queue.then(() =>
    requestHistory(city, key)
  );

  queue = task.catch(() => {});

  const tracked = task.finally(() => {
    pending.delete(key);
  });

  // Prevent unhandled rejection when every
  // component unsubscribes during navigation.
  tracked.catch(() => {});

  pending.set(key, tracked);

  return subscribe(tracked, signal);
}

export function getHistoricalCache(city) {
  const key = getKey(city);
  const entry = readCache(key);

  return entry?.data ?? null;
}