import { useEffect, useRef, useState } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  ZoomControl,
  useMapEvents,
} from "react-leaflet";

import {
  Globe,
  Crosshair,
  Thermometer,
  Wind,
  MapPin,
  LoaderCircle,
  MousePointerClick,
  X,
} from "lucide-react";

import "leaflet/dist/leaflet.css";

// Automatically move when searched city changes
function MapUpdater({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo([latitude, longitude], 4, {
      duration: 2,
    });
  }, [latitude, longitude, map]);

  return null;
}

// Detect clicks anywhere on the map
function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect({
        latitude: e.latlng.lat,
        longitude: e.latlng.lng,
      });
    },
  });

  return null;
}

// Custom map controls
function MapControls({ latitude, longitude }) {
  const map = useMap();

  const buttonStyle =
    "flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#101714]/95 text-white shadow-lg backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[#A3FF12] hover:text-black active:scale-95";

  return (
    <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
      <button
        type="button"
        title="World view"
        aria-label="World view"
        onClick={() =>
          map.flyTo([20, 0], 2, { duration: 2 })
        }
        className={buttonStyle}
      >
        <Globe size={18} />
      </button>

      <button
        type="button"
        title="Selected city"
        aria-label="Selected city"
        onClick={() =>
          map.flyTo([latitude, longitude], 8, {
            duration: 2,
          })
        }
        className={buttonStyle}
      >
        <Crosshair size={18} />
      </button>
    </div>
  );
}

// Reusable glowing marker
function ClimateMarker({ position, children }) {
  return (
    <>
      <CircleMarker
        center={position}
        radius={24}
        interactive={false}
        pathOptions={{
          color: "#A3FF12",
          fillColor: "#A3FF12",
          fillOpacity: 0.06,
          weight: 1,
          opacity: 0.25,
        }}
      />

      <CircleMarker
        center={position}
        radius={14}
        interactive={false}
        pathOptions={{
          color: "#A3FF12",
          fillColor: "#A3FF12",
          fillOpacity: 0.2,
          weight: 1,
          opacity: 0.7,
        }}
      />

      <CircleMarker
        center={position}
        radius={7}
        pathOptions={{
          color: "#ffffff",
          fillColor: "#A3FF12",
          fillOpacity: 1,
          weight: 2,
        }}
      >
        {children}
      </CircleMarker>
    </>
  );
}

// Air quality status
function getAQIStatus(aqi) {
  if (!Number.isFinite(aqi)) {
    return { label: "Unavailable", color: "#a1a1aa" };
  }

  if (aqi <= 50) {
    return { label: "Good", color: "#A3FF12" };
  }

  if (aqi <= 100) {
    return { label: "Moderate", color: "#facc15" };
  }

  if (aqi <= 150) {
    return {
      label: "Sensitive groups at risk",
      color: "#fb923c",
    };
  }

  if (aqi <= 200) {
    return { label: "Unhealthy", color: "#f87171" };
  }

  if (aqi <= 300) {
    return { label: "Very unhealthy", color: "#c084fc" };
  }

  return { label: "Hazardous", color: "#fb7185" };
}

export default function ClimateMap({ data }) {
  const [clickedLocation, setClickedLocation] =
    useState(null);

  const requestId = useRef(0);

  const isValidLocation =
    Number.isFinite(data?.latitude) &&
    Number.isFinite(data?.longitude);

  // Fetch live climate for clicked coordinates
  async function handleMapClick(location) {
    const currentRequest = ++requestId.current;

    setClickedLocation({
      ...location,
      loading: true,
      error: false,
    });

    try {
      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m`;

      const airUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}&current=us_aqi`;

      const [weatherRes, airRes] = await Promise.all([
        fetch(weatherUrl),
        fetch(airUrl),
      ]);

      if (!weatherRes.ok || !airRes.ok) {
        throw new Error("Climate data unavailable");
      }

      const weather = await weatherRes.json();
      const air = await airRes.json();

      // Ignore outdated requests
      if (currentRequest !== requestId.current) return;

      setClickedLocation({
        ...location,
        temperature:
          weather.current?.temperature_2m,
        aqi: air.current?.us_aqi,
        loading: false,
        error: false,
      });
    } catch (error) {
      if (currentRequest !== requestId.current) return;

      setClickedLocation({
        ...location,
        loading: false,
        error: true,
      });
    }
  }

  function clearSelectedLocation() {
    requestId.current++;
    setClickedLocation(null);
  }

  if (!isValidLocation) {
    return (
      <div className="flex h-96 items-center justify-center rounded-xl border border-white/10 bg-[#101714] text-sm text-zinc-500">
        Location data unavailable
      </div>
    );
  }

  const position = [data.latitude, data.longitude];

  const aqiStatus = getAQIStatus(
    clickedLocation?.aqi
  );

  return (
    <div className="relative h-[450px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#101714]">

      {/* Top left live indicator */}
      <div className="pointer-events-none absolute left-3 top-3 z-[1000] flex items-center gap-2 rounded-full border border-white/10 bg-[#101714]/95 px-3 py-2 shadow-lg backdrop-blur-md">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A3FF12] opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#A3FF12]" />
        </span>

        <span className="text-[10px] font-semibold tracking-wider text-white sm:text-xs">
          LIVE CLIMATE MAP
        </span>
      </div>

      {/* Map */}
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        maxZoom={12}
        scrollWheelZoom={true}
        zoomControl={false}
        worldCopyJump={true}
        className="h-full w-full"
      >
        {/* Working map tiles - no API key */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ZoomControl position="bottomright" />

        <MapControls
          latitude={data.latitude}
          longitude={data.longitude}
        />

        <MapUpdater
          latitude={data.latitude}
          longitude={data.longitude}
        />

        <MapClickHandler
          onSelect={handleMapClick}
        />

        {/* Searched city */}
        <ClimateMarker position={position}>
          <Popup>
            <div className="min-w-[160px]">
              <strong>{data.city}</strong>

              <p className="mt-2">
                Temperature:{" "}
                {data.temperature ?? "--"}°C
              </p>

              <p>
                US AQI: {data.aqi ?? "--"}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                Searched location
              </p>
            </div>
          </Popup>
        </ClimateMarker>

        {/* User clicked location */}
        {clickedLocation && (
          <ClimateMarker
            position={[
              clickedLocation.latitude,
              clickedLocation.longitude,
            ]}
          >
            <Popup>
              <div className="min-w-[160px]">
                <strong>Exploring location</strong>

                {clickedLocation.loading ? (
                  <p>Fetching climate data...</p>
                ) : clickedLocation.error ? (
                  <p>Climate data unavailable</p>
                ) : (
                  <>
                    <p className="mt-2">
                      Temperature:{" "}
                      {clickedLocation.temperature ?? "--"}°C
                    </p>

                    <p>
                      US AQI:{" "}
                      {clickedLocation.aqi ?? "--"}
                    </p>
                  </>
                )}
              </div>
            </Popup>
          </ClimateMarker>
        )}
      </MapContainer>

      {/* Interactive instruction */}
      {!clickedLocation && (
        <div className="pointer-events-none absolute bottom-8 left-3 z-[1000] flex max-w-[220px] items-center gap-2 rounded-xl border border-white/10 bg-[#101714]/95 px-3 py-3 shadow-lg backdrop-blur-md sm:max-w-none">
          <MousePointerClick
            size={17}
            className="shrink-0 text-[#A3FF12]"
          />

          <div>
            <p className="text-xs font-medium text-white">
              Explore the world
            </p>

            <p className="mt-1 text-[10px] text-zinc-400">
              Click anywhere to analyze local climate
            </p>
          </div>
        </div>
      )}

      {/* Selected location panel */}
      {clickedLocation && (
        <div className="absolute bottom-8 left-3 z-[1000] w-[200px] rounded-xl border border-white/10 bg-[#101714]/95 p-4 shadow-2xl backdrop-blur-md transition-all sm:w-[240px]">

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[#A3FF12]">
              <MapPin size={14} />

              <span className="text-[10px] font-semibold tracking-wider">
                SELECTED LOCATION
              </span>
            </div>

            <button
              type="button"
              title="Close"
              aria-label="Close selected location"
              onClick={clearSelectedLocation}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {clickedLocation.loading ? (
            <div className="flex h-[90px] items-center gap-2 text-sm text-zinc-400">
              <LoaderCircle
                size={18}
                className="animate-spin text-[#A3FF12]"
              />

              Analyzing climate...
            </div>
          ) : clickedLocation.error ? (
            <p className="mt-4 text-sm text-zinc-400">
              Climate data unavailable here.
            </p>
          ) : (
            <>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#A3FF12]/10 text-[#A3FF12]">
                  <Thermometer size={19} />
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400">
                    Temperature
                  </p>

                  <p className="text-xl font-semibold text-white">
                    {clickedLocation.temperature ?? "--"}°C
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-zinc-300">
                  <Wind size={19} />
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400">
                    US Air Quality Index
                  </p>

                  <p className="text-sm font-semibold text-white">
                    {clickedLocation.aqi ?? "--"}
                    {" · "}
                    <span style={{ color: aqiStatus.color }}>
                      {aqiStatus.label}
                    </span>
                  </p>
                </div>
              </div>
            </>
          )}

          <div className="mt-3 border-t border-white/10 pt-3">
            <p className="font-mono text-[10px] text-zinc-500">
              {clickedLocation.latitude.toFixed(2)},
              {" "}
              {clickedLocation.longitude.toFixed(2)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}