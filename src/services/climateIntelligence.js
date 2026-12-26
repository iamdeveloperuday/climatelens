import {
  getCountries,
  getPopulation,
} from "./populationApi";

const cache = new Map();
const pending = new Map();
const TTL = 15 * 60 * 1000;

const DEFAULT_CITY = {
  name: "Birgunj",
  country: "Nepal",
  latitude: 27.01,
  longitude: 84.88,
};

async function readJSON(url, signal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "Data provider rate limit reached. Please wait and retry."
        : `Data provider returned ${response.status}`
    );
  }

  return response.json();
}

export async function searchInsightCities(query, signal) {
  if (!query.trim()) return [];

  const url =
    "https://geocoding-api.open-meteo.com/v1/search?" +
    new URLSearchParams({
      name: query,
      count: "6",
      language: "en",
      format: "json",
    });

  const data = await readJSON(url, signal);

  return data.results ?? [];
}

function getAQIInfo(aqi) {
  if (!Number.isFinite(aqi)) {
    return { label: "Unavailable", level: 0 };
  }

  if (aqi <= 50) return { label: "Good", level: 0 };
  if (aqi <= 100) return { label: "Moderate", level: 1 };

  if (aqi <= 150) {
    return {
      label: "Unhealthy for sensitive groups",
      level: 2,
    };
  }

  if (aqi <= 200) return { label: "Unhealthy", level: 3 };
  if (aqi <= 300) return { label: "Very unhealthy", level: 4 };

  return { label: "Hazardous", level: 5 };
}

function createInsights({ temperature, aqi, pm25, population }) {
  const insights = [];

  if (Number.isFinite(temperature)) {
    insights.push({
      id: "temperature",
      category: "Temperature",
      title: "Current temperature",
      value: `${temperature.toFixed(1)}°C`,
      description:
        temperature >= 35
          ? "Very warm conditions. Stay hydrated and take breaks in cooler places."
          : temperature >= 30
          ? "Warm conditions. Pay attention to hydration and heat exposure."
          : "Temperature is below 30°C. This reading alone does not indicate unusual climate conditions.",
      level: temperature >= 35 ? "warning" : "neutral",
    });
  }

  if (Number.isFinite(aqi)) {
    const status = getAQIInfo(aqi);

    insights.push({
      id: "air",
      category: "Air quality",
      title: status.label,
      value: `AQI ${Math.round(aqi)}`,
      description:
        aqi <= 50
          ? "Air quality is currently in the good US AQI category."
          : aqi <= 100
          ? "Air quality is moderate. People who are unusually sensitive should monitor conditions."
          : "Elevated pollution may affect sensitive groups. Follow local air-quality guidance.",
      level: aqi > 100 ? "warning" : "neutral",
    });
  }

  if (Number.isFinite(pm25)) {
    insights.push({
      id: "particles",
      category: "Pollution",
      title: "Fine particulate matter",
      value: `${pm25.toFixed(1)} µg/m³`,
      description:
        "PM2.5 measures small airborne particles. A single hourly reading cannot establish long-term exposure.",
      level: "neutral",
    });
  }

  if (population) {
    insights.push({
      id: "population",
      category: "Population",
      title: "National population context",
      value: population.population.toLocaleString(),
      description:
        "This is a national estimate, not the selected city's population. Population alone does not prove environmental pressure.",
      level: "neutral",
    });
  }

  return insights;
}

function createRecommendations({ temperature, aqi }) {
  const recommendations = [];

  if (temperature >= 30) {
    recommendations.push(
      "Drink water regularly and take breaks during warm conditions."
    );
  }

  if (aqi > 100) {
    recommendations.push(
      "Check local air-quality alerts and reduce strenuous outdoor activity when appropriate."
    );
  }

  recommendations.push(
    "Compare repeated readings and long-term records before drawing climate conclusions.",
    "Use local environmental reports alongside this dashboard."
  );

  return recommendations;
}

async function loadIntelligence(city, signal) {
  const latitude = Number(city.latitude);
  const longitude = Number(city.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    throw new Error("Invalid city coordinates.");
  }

  const coordinates = {
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: "auto",
  };

  const weatherURL =
    "https://api.open-meteo.com/v1/forecast?" +
    new URLSearchParams({
      ...coordinates,
      current: "temperature_2m,relative_humidity_2m",
    });

  const airURL =
    "https://air-quality-api.open-meteo.com/v1/air-quality?" +
    new URLSearchParams({
      ...coordinates,
      current: "us_aqi,pm2_5",
    });

  const [weatherResult, airResult, countriesResult] =
    await Promise.allSettled([
      readJSON(weatherURL, signal),
      readJSON(airURL, signal),
      getCountries(),
    ]);

  if (signal.aborted) {
    throw new DOMException("Cancelled", "AbortError");
  }

  const weather =
    weatherResult.status === "fulfilled"
      ? weatherResult.value.current
      : null;

  const air =
    airResult.status === "fulfilled"
      ? airResult.value.current
      : null;

  let population = null;

  if (countriesResult.status === "fulfilled") {
    const matched = countriesResult.value.find(
      (item) =>
        item.name.toLowerCase() ===
        city.country?.toLowerCase()
    );

    if (matched) {
      try {
        const records = await getPopulation(matched.code);

        if (signal.aborted) {
          throw new DOMException("Cancelled", "AbortError");
        }

        population = [...records]
          .reverse()
          .find((item) =>
            Number.isFinite(item.population)
          );
      } catch (error) {
        if (signal.aborted) throw error;
      }
    }
  }

  const temperature = weather?.temperature_2m ?? null;
  const humidity =
    weather?.relative_humidity_2m ?? null;
  const aqi = air?.us_aqi ?? null;
  const pm25 = air?.pm2_5 ?? null;

  if (!weather && !air && !population) {
    throw new Error(
      "No environmental data could be loaded. Try again later."
    );
  }

  const values = {
    temperature,
    humidity,
    aqi,
    pm25,
    population,
  };

  return {
    city,
    ...values,
    updatedAt: new Date().toISOString(),
    insights: createInsights(values),
    recommendations: createRecommendations(values),
    unavailable: [
      !weather && "Temperature",
      !air && "Air quality",
      !population && "Population",
    ].filter(Boolean),
  };
}

export async function getClimateIntelligence(
  city = DEFAULT_CITY,
  { force = false } = {}
) {
  const key = `${city.latitude}:${city.longitude}`;
  const cached = cache.get(key);

  if (
    !force &&
    cached &&
    Date.now() - cached.time < TTL
  ) {
    return cached.data;
  }

  if (pending.has(key)) {
    return pending.get(key);
  }

  const controller = new AbortController();

  const promise = loadIntelligence(
    city,
    controller.signal
  )
    .then((data) => {
      cache.set(key, {
        time: Date.now(),
        data,
      });

      return data;
    })
    .finally(() => {
      if (pending.get(key) === promise) {
        pending.delete(key);
      }
    });

  pending.set(key, promise);

  return promise;
}

export { DEFAULT_CITY };