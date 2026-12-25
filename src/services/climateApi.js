const WEATHER_API = "https://api.open-meteo.com/v1/forecast";
const AIR_API = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

async function getJSON(url, signal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error("Climate data unavailable. Please try again.");
  }

  return response.json();
}

function buildURL(endpoint, params) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params);
  return url;
}

// Get matching city suggestions
export async function searchCities(query, signal) {
  if (!query || query.trim().length < 2) return [];

  const url = buildURL(GEO_API, {
    name: query.trim(),
    count: 7,
    language: "en",
    format: "json",
  });

  const data = await getJSON(url, signal);
  return data.results ?? [];
}

// Find the latest hourly data at or before current time
function getCurrentIndex(response) {
  const times = response.hourly?.time ?? [];
  const currentTime = response.current?.time;

  if (!currentTime) return -1;

  let index = -1;

  for (let i = 0; i < times.length; i++) {
    if (times[i] <= currentTime) {
      index = i;
    } else {
      break;
    }
  }

  return index;
}

// Calculate change from approximately 24 hours earlier
function getChange(response, key) {
  const current = response.current?.[key];
  const values = response.hourly?.[key] ?? [];

  const index = getCurrentIndex(response);

  if (current == null || index < 24) {
    return null;
  }

  const previous = values[index - 24];

  if (previous == null) return null;

  return Number((current - previous).toFixed(1));
}

// Get the latest 24 hourly temperature readings
function getTemperatureHistory(weather) {
  const times = weather.hourly?.time ?? [];
  const temperatures =
    weather.hourly?.temperature_2m ?? [];

  const currentIndex = getCurrentIndex(weather);

  if (currentIndex < 0) return [];

  const startIndex = Math.max(
    0,
    currentIndex - 23
  );

  return times
    .slice(startIndex, currentIndex + 1)
    .map((time, index) => ({
      time,
      temperature: temperatures[startIndex + index],
    }))
    .filter((item) => item.temperature != null);
}

// Fetch weather and air quality
export async function getClimateData(
  cityOrLocation = "Birgunj",
  signal
) {
  let location = cityOrLocation;

  if (typeof cityOrLocation === "string") {
    const cities = await searchCities(
      cityOrLocation,
      signal
    );

    if (!cities.length) {
      throw new Error(
        "City not found. Try another spelling."
      );
    }

    location = cities[0];
  }

  const coordinates = {
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: "auto",
    past_days: 2,
    forecast_days: 1,
  };

  const weatherVariables =
    "temperature_2m,relative_humidity_2m,wind_speed_10m";

  const airVariables = "us_aqi,pm2_5";

  const weatherURL = buildURL(WEATHER_API, {
    ...coordinates,
    current: weatherVariables,
    hourly: weatherVariables,
  });

  const airURL = buildURL(AIR_API, {
    ...coordinates,
    current: airVariables,
    hourly: airVariables,
  });

  const [weather, air] = await Promise.all([
    getJSON(weatherURL, signal),
    getJSON(airURL, signal),
  ]);

  return {
    city: location.name,
    country: location.country,
    region: location.admin1,

    latitude: location.latitude,
    longitude: location.longitude,

    temperature:
      weather.current?.temperature_2m ?? null,

    humidity:
      weather.current?.relative_humidity_2m ?? null,

    wind:
      weather.current?.wind_speed_10m ?? null,

    aqi:
      air.current?.us_aqi ?? null,

    pm25:
      air.current?.pm2_5 ?? null,

    updatedAt: weather.current?.time,
    airUpdatedAt: air.current?.time,

    // NEW: Real hourly temperature data for chart
    temperatureHistory:
      getTemperatureHistory(weather),

    changes: {
      temperature: getChange(
        weather,
        "temperature_2m"
      ),

      humidity: getChange(
        weather,
        "relative_humidity_2m"
      ),

      wind: getChange(
        weather,
        "wind_speed_10m"
      ),

      aqi: getChange(
        air,
        "us_aqi"
      ),
    },
  };
}