export const PREFERENCES_KEY = "climatelens-preferences-v1";

export const DEFAULT_PREFERENCES = {
  temperatureUnit: "celsius",
  defaultCity: "Birgunj",
  reducedMotion: false,
};

export const AVAILABLE_CITIES = [
  "Birgunj",
  "Kathmandu",
  "Pokhara",
  "Delhi",
  "Mumbai",
  "London",
  "New York",
  "Tokyo",
  "Sydney",
];

function normalizePreferences(value) {
  return {
    temperatureUnit:
      value?.temperatureUnit === "fahrenheit"
        ? "fahrenheit"
        : "celsius",

    defaultCity:
      typeof value?.defaultCity === "string" &&
      value.defaultCity.trim()
        ? value.defaultCity.trim()
        : DEFAULT_PREFERENCES.defaultCity,

    reducedMotion: Boolean(value?.reducedMotion),
  };
}

export function getPreferences() {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY);

    if (!stored) {
      return { ...DEFAULT_PREFERENCES };
    }

    return normalizePreferences(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences) {
  const normalized = normalizePreferences(preferences);

  try {
    localStorage.setItem(
      PREFERENCES_KEY,
      JSON.stringify(normalized)
    );

    return true;
  } catch {
    return false;
  }
}

export function resetPreferences() {
  try {
    localStorage.removeItem(PREFERENCES_KEY);
    return true;
  } catch {
    return false;
  }
}

export function formatTemperature(
  celsius,
  unit = "celsius",
  digits = 1
) {
  if (!Number.isFinite(celsius)) return "N/A";

  if (unit === "fahrenheit") {
    return `${((celsius * 9) / 5 + 32).toFixed(digits)}°F`;
  }

  return `${celsius.toFixed(digits)}°C`;
}

export function convertTemperature(
  celsius,
  unit = "celsius"
) {
  if (!Number.isFinite(celsius)) return null;

  return unit === "fahrenheit"
    ? (celsius * 9) / 5 + 32
    : celsius;
}

export function getTemperatureSymbol(unit) {
  return unit === "fahrenheit" ? "°F" : "°C";
}

export function applyPreferences(preferences) {
  if (typeof document === "undefined") return;

  document.documentElement.dataset.climateMotion =
    preferences.reducedMotion ? "reduced" : "normal";
}