import { useEffect, useRef, useState } from "react";
import Globe from "react-globe.gl";
import {
  Loader2,
  RefreshCw,
  X,
  Flame,
  Snowflake,
  Wind,
  Leaf,
  LocateFixed,
} from "lucide-react";

const locations = [
  { name: "Birgunj", country: "Nepal", lat: 27.01, lon: 84.88 },
  { name: "London", country: "UK", lat: 51.51, lon: -0.13 },
  { name: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  { name: "Tokyo", country: "Japan", lat: 35.68, lon: 139.69 },
  { name: "Dubai", country: "UAE", lat: 25.2, lon: 55.27 },
  { name: "Sydney", country: "Australia", lat: -33.87, lon: 151.21 },
  { name: "Cairo", country: "Egypt", lat: 30.04, lon: 31.24 },
  { name: "Rio de Janeiro", country: "Brazil", lat: -22.91, lon: -43.17 },
  { name: "Toronto", country: "Canada", lat: 43.65, lon: -79.38 },
  { name: "Cape Town", country: "South Africa", lat: -33.92, lon: 18.42 },
  { name: "Singapore", country: "Singapore", lat: 1.35, lon: 103.82 },
  { name: "Reykjavik", country: "Iceland", lat: 64.15, lon: -21.94 },
];

function getAQIColor(aqi) {
  if (aqi == null) return "#71717A";
  if (aqi <= 50) return "#22C55E";
  if (aqi <= 100) return "#EAB308";
  if (aqi <= 150) return "#F97316";
  if (aqi <= 200) return "#EF4444";
  if (aqi <= 300) return "#A855F7";
  return "#7F1D1D";
}

function getTemperatureColor(temp) {
  if (temp == null) return "#71717A";
  if (temp < 0) return "#60A5FA";
  if (temp < 15) return "#38BDF8";
  if (temp < 25) return "#A3FF12";
  if (temp < 35) return "#FACC15";
  return "#F97316";
}

const temperatureLegend = [
  { color: "#60A5FA", label: "Below 0°C" },
  { color: "#38BDF8", label: "0–<15°C" },
  { color: "#A3FF12", label: "15–<25°C" },
  { color: "#FACC15", label: "25–<35°C" },
  { color: "#F97316", label: "35°C+" },
];

const airLegend = [
  { color: "#22C55E", label: "0–50 Good" },
  { color: "#EAB308", label: "51–100 Moderate" },
  { color: "#F97316", label: "101–150 Sensitive groups" },
  { color: "#EF4444", label: "151–200 Unhealthy" },
  { color: "#A855F7", label: "201–300 Very unhealthy" },
  { color: "#7F1D1D", label: "301+ Hazardous" },
];

export default function GlobalMap() {
  const globeRef = useRef(null);
  const globeContainerRef = useRef(null);

  const [temperatures, setTemperatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("temperature");
  const [selectedLocation, setSelectedLocation] = useState(null);

  const [globeSize, setGlobeSize] = useState({
    width: 600,
    height: 550,
  });

  // Fetch live climate data
  async function loadTemperatures() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled(
        locations.map(async (location) => {
          const weatherParams = new URLSearchParams({
            latitude: location.lat,
            longitude: location.lon,
            current: "temperature_2m",
            timezone: "auto",
          });

          const airParams = new URLSearchParams({
            latitude: location.lat,
            longitude: location.lon,
            current: "us_aqi,pm2_5",
            timezone: "auto",
          });

          const [weatherResponse, airResponse] = await Promise.all([
            fetch(`https://api.open-meteo.com/v1/forecast?${weatherParams}`),
            fetch(
              `https://air-quality-api.open-meteo.com/v1/air-quality?${airParams}`,
            ),
          ]);

          if (!weatherResponse.ok || !airResponse.ok) {
            throw new Error(`Could not load ${location.name}`);
          }

          const [weather, air] = await Promise.all([
            weatherResponse.json(),
            airResponse.json(),
          ]);

          return {
            ...location,
            temperature: weather.current?.temperature_2m ?? null,
            aqi: air.current?.us_aqi ?? null,
            pm25: air.current?.pm2_5 ?? null,
          };
        }),
      );

      const successful = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      setTemperatures(successful);

      setSelectedLocation(
        (previous) =>
          successful.find((item) => item.name === previous?.name) ?? null,
      );

      if (successful.length === 0) {
        setError("Unable to load global climate data. Please try again.");
      } else if (successful.length < locations.length) {
        setError("Some locations could not be loaded. Showing available data.");
      }
    } catch {
      setError("Unable to load global climate data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Initial API request
  useEffect(() => {
    loadTemperatures();
  }, []);

  // Responsive globe
  useEffect(() => {
    const element = globeContainerRef.current;

    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setGlobeSize({
        width: Math.floor(entry.contentRect.width),
        height: 550,
      });
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // Initial globe rotation
  useEffect(() => {
    if (!globeRef.current) return;

    const controls = globeRef.current.controls();

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controls.enablePan = false;

    globeRef.current.pointOfView({
      lat: 20,
      lng: 70,
      altitude: 2.2,
    });

    return () => {
      controls.autoRotate = false;
    };
  }, []);

  useEffect(() => {
    if (!globeRef.current) return;

    globeRef.current.controls().autoRotate = !selectedLocation;
  }, [selectedLocation]);

  // Focus any selected location
  function focusLocation(location, shouldScroll = false) {
    if (!location || !globeRef.current) return;

    const controls = globeRef.current.controls();

    controls.autoRotate = false;

    setSelectedLocation(location);

    globeRef.current.pointOfView(
      {
        lat: location.lat,
        lng: location.lon,
        altitude: 1.8,
      },
      1200,
    );

    if (shouldScroll) {
      globeContainerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }

  // Close location and resume rotation
  function closeLocation() {
    setSelectedLocation(null);

    if (globeRef.current) {
      globeRef.current.controls().autoRotate = true;
    }
  }

  // Temperature statistics
  const validTemperatures = temperatures
    .map((item) => item.temperature)
    .filter((value) => value != null);

  // Hottest location
  const hottest = temperatures
    .filter((item) => item.temperature != null)
    .reduce(
      (best, item) =>
        !best || item.temperature > best.temperature ? item : best,
      null,
    );

  // Coldest location
  const coldest = temperatures
    .filter((item) => item.temperature != null)
    .reduce(
      (best, item) =>
        !best || item.temperature < best.temperature ? item : best,
      null,
    );

  // Highest AQI
  const polluted = temperatures
    .filter((item) => item.aqi != null)
    .reduce((best, item) => (!best || item.aqi > best.aqi ? item : best), null);

  // Lowest AQI
  const cleanest = temperatures
    .filter((item) => item.aqi != null)
    .reduce((best, item) => (!best || item.aqi < best.aqi ? item : best), null);

  const climateHighlights = [
    {
      title: "Hottest monitored city",
      location: hottest,
      value: hottest ? `${hottest.temperature}°C` : "--",
      color: "#FB923C",
      icon: Flame,
    },
    {
      title: "Coldest monitored city",
      location: coldest,
      value: coldest ? `${coldest.temperature}°C` : "--",
      color: "#38BDF8",
      icon: Snowflake,
    },
    {
      title: "Highest monitored AQI",
      location: polluted,
      value: polluted ? `${polluted.aqi} AQI` : "--",
      color: "#EF4444",
      icon: Wind,
    },
    {
      title: "Lowest monitored AQI",
      location: cleanest,
      value: cleanest ? `${cleanest.aqi} AQI` : "--",
      color: "#A3FF12",
      icon: Leaf,
    },
  ];

const locateMe = () => {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (!globeRef.current) return;

      // Stop rotation before moving
      globeRef.current.controls().autoRotate = false;

      globeRef.current.pointOfView(
        {
          lat: coords.latitude,
          lng: coords.longitude,
          altitude: 1.5,
        },
        1500
      );
    },
    () => alert("Unable to access your location.")
  );
};

  return (
    <div className="space-y-6">
     {/* Header */}
<div>
  <p className="mb-2 text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
    PLANETARY EXPLORATION
  </p>

  <h1 className="text-3xl font-semibold md:text-4xl">
    Explore our planet.
  </h1>

  <p className="mt-3 text-sm text-zinc-400">
    Explore real-world temperature and air quality estimates across
    selected locations worldwide.
  </p>

  {/* Live data indicator */}
  <div className="mt-4 flex items-center gap-2">
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A3FF12] opacity-60"></span>
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#A3FF12]"></span>
    </span>

    <span className="text-[10px] font-medium tracking-[0.15em] text-[#A3FF12]">
      LIVE CLIMATE DATA
    </span>
  </div>

  <button
  onClick={locateMe}
  className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-zinc-300 transition hover:border-[#A3FF12]/40 hover:text-[#A3FF12]"
>
  <LocateFixed size={16} />
  Locate Me
</button>
</div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#101714] p-5">
          <p className="text-xs text-zinc-500">Locations monitored</p>

          <h3 className="mt-2 text-2xl font-semibold">{temperatures.length}</h3>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#101714] p-5">
          <p className="text-xs text-zinc-500">Highest temperature</p>

          <h3 className="mt-2 text-2xl font-semibold text-orange-400">
            {validTemperatures.length
              ? `${Math.max(...validTemperatures)}°C`
              : "--"}
          </h3>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#101714] p-5">
          <p className="text-xs text-zinc-500">Lowest temperature</p>

          <h3 className="mt-2 text-2xl font-semibold text-sky-400">
            {validTemperatures.length
              ? `${Math.min(...validTemperatures)}°C`
              : "--"}
          </h3>
        </div>
      </div>

      {/* Globe section */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101714] p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-medium">
              Global{" "}
              {viewMode === "temperature" ? "temperature" : "air quality"} globe
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              {viewMode === "temperature"
                ? "Current temperature estimates · °C"
                : "Current US Air Quality Index · AQI"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View toggle */}
            <div className="flex rounded-lg border border-white/10 p-1">
              <button
                onClick={() => setViewMode("temperature")}
                className={`rounded-md px-3 py-2 text-xs transition ${
                  viewMode === "temperature"
                    ? "bg-[#A3FF12] text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Temperature
              </button>

              <button
                onClick={() => setViewMode("air")}
                className={`rounded-md px-3 py-2 text-xs transition ${
                  viewMode === "air"
                    ? "bg-[#A3FF12] text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Air Quality
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={loadTemperatures}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 transition hover:border-[#A3FF12]/50 hover:text-[#A3FF12] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RefreshCw size={15} />
              )}
              Refresh
            </button>
          </div>
        </div>

        {/* Interactive 3D Globe */}
        <div
          ref={globeContainerRef}
          className="relative h-[550px] overflow-hidden rounded-xl bg-[#050B08]"
        >
          <Globe
            ref={globeRef}
            width={globeSize.width}
            height={globeSize.height}
            backgroundColor="rgba(0,0,0,0)"
            globeImageUrl="https://unpkg.com/three-globe/example/img/earth-dark.jpg"
            bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
            showAtmosphere={true}
            atmosphereColor="#A3FF12"
            atmosphereAltitude={0.12}
            pointsData={temperatures}
            pointLat="lat"
            pointLng="lon"
            pointColor={(location) =>
              viewMode === "temperature"
                ? getTemperatureColor(location.temperature)
                : getAQIColor(location.aqi)
            }
            pointAltitude={0.025}
            pointRadius={0.7}
            pointsMerge={false}
            onPointClick={(location) => focusLocation(location)}
          />

          {/* Globe information */}
          <div className="pointer-events-none absolute left-4 top-4 md:left-6 md:top-6">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#A3FF12]" />

              <p className="text-[10px] tracking-[0.2em] text-[#A3FF12] md:text-xs">
                LIVE PLANETARY MONITORING
              </p>
            </div>

            <p className="mt-2 text-xs text-zinc-500">
              Drag to explore · Scroll to zoom
            </p>
          </div>

          {/* Decorative coordinates */}
          <div className="pointer-events-none absolute right-5 top-5 hidden text-right md:block">
            <p className="font-mono text-xs text-zinc-600">
              CLIMATELENS / EARTH
            </p>

            <p className="mt-1 font-mono text-xs text-zinc-700">
              {selectedLocation
                ? `${selectedLocation.lat.toFixed(2)}°, ${selectedLocation.lon.toFixed(2)}°`
                : "27.01° N · 84.88° E"}
            </p>
          </div>

          {/* Selected location */}
          {selectedLocation && (
            <div className="absolute bottom-4 right-4 z-10 w-56 rounded-xl border border-[#A3FF12]/20 bg-[#101714]/95 p-5 backdrop-blur-xl">
              <button
                onClick={closeLocation}
                aria-label="Close location"
                className="absolute right-3 top-3 text-zinc-500 transition hover:text-white"
              >
                <X size={17} />
              </button>

              <p className="mb-2 text-[10px] tracking-widest text-[#A3FF12]">
                LOCATION DATA
              </p>

              <h3 className="text-lg font-semibold">{selectedLocation.name}</h3>

              <p className="text-xs text-zinc-500">
                {selectedLocation.country}
              </p>

              <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">Temperature</span>

                  <span
                    style={{
                      color: getTemperatureColor(selectedLocation.temperature),
                    }}
                  >
                    {selectedLocation.temperature != null
                      ? `${selectedLocation.temperature}°C`
                      : "--"}
                  </span>
                </div>

                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">US AQI</span>

                  <span
                    style={{
                      color: getAQIColor(selectedLocation.aqi),
                    }}
                  >
                    {selectedLocation.aqi ?? "--"}
                  </span>
                </div>

                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">PM2.5</span>

                  <span>
                    {selectedLocation.pm25 != null
                      ? `${selectedLocation.pm25} µg/m³`
                      : "--"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Legend */}
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <span className="text-xs text-zinc-400">
            {viewMode === "temperature"
              ? "Temperature legend:"
              : "US AQI legend:"}
          </span>

          {(viewMode === "temperature" ? temperatureLegend : airLegend).map(
            (item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span className="text-xs text-zinc-500">{item.label}</span>
              </div>
            ),
          )}
        </div>

        {loading && (
          <p className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
            <Loader2 size={14} className="animate-spin" />
            Loading worldwide climate data...
          </p>
        )}

        {error && <p className="mt-4 text-xs text-amber-400">{error}</p>}
      </section>

      {/* Global Climate Intelligence */}
      <section className="rounded-2xl border border-white/10 bg-[#101714] p-6">
        <div className="mb-6">
          <p className="text-xs tracking-[0.2em] text-[#A3FF12]">
            PLANETARY INTELLIGENCE
          </p>

          <h2 className="mt-2 text-2xl font-semibold">Climate extremes.</h2>

          <p className="mt-2 text-sm text-zinc-500">
            Real-time comparisons across monitored locations. Select a card to
            explore its location.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {climateHighlights.map((item) => {
            const Icon = item.icon;

            const isSelected = selectedLocation?.name === item.location?.name;

            return (
              <button
                key={item.title}
                onClick={() => focusLocation(item.location, true)}
                disabled={!item.location}
                className={`w-full rounded-xl border bg-white/[0.025] p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#A3FF12]/30 hover:bg-[#A3FF12]/[0.03] disabled:cursor-not-allowed ${
                  isSelected ? "border-[#A3FF12]/50" : "border-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="rounded-lg p-2"
                    style={{
                      color: item.color,
                      backgroundColor: `${item.color}15`,
                    }}
                  >
                    <Icon size={20} />
                  </div>

                  <span className="text-[10px] uppercase tracking-wider text-zinc-600">
                    Live
                  </span>
                </div>

                <p className="mt-5 text-xs text-zinc-500">{item.title}</p>

                <h3 className="mt-2 text-lg font-semibold">
                  {item.location?.name ?? "Unavailable"}
                </h3>

                <p className="mt-1 text-xs text-zinc-500">
                  {item.location?.country ?? "—"}
                </p>

                <p
                  className="mt-4 text-2xl font-semibold"
                  style={{ color: item.color }}
                >
                  {item.value}
                </p>

                <p className="mt-4 text-[10px] tracking-wide text-zinc-600">
                  EXPLORE LOCATION ↗
                </p>
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-xs text-zinc-600">
          Rankings are calculated from the {temperatures.length} locations
          currently loaded, not from every city worldwide.
        </p>
      </section>

      {/* Data source */}
      <p className="text-xs text-zinc-600">
        Source: Open-Meteo · Model-based weather and air quality estimates.
        Locations are sampled, not a continuous global heatmap.
      </p>
    </div>
  );
}
