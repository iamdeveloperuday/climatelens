import {
  memo,
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  Check,
  ChevronDown,
  Database,
  ExternalLink,
  Globe2,
  Info,
  MapPin,
  Monitor,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Thermometer,
  Zap,
} from "lucide-react";

import {
  AVAILABLE_CITIES,
  DEFAULT_PREFERENCES,
  PREFERENCES_KEY,
  applyPreferences,
  formatTemperature,
  getPreferences,
  resetPreferences,
  savePreferences,
} from "../services/appPreferences";

const CARD =
  "rounded-2xl border border-white/10 bg-[#101713]";

const GREEN = "#A3FF12";

/* =========================================
   SECTION HEADER
========================================= */

const SectionHeader = memo(function SectionHeader({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex items-start gap-4">
      <div
        className="
          flex h-11 w-11 shrink-0 items-center
          justify-center rounded-xl
          bg-[#A3FF12]/10 text-[#A3FF12]
        "
      >
        <Icon size={22} strokeWidth={1.9} />
      </div>

      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-white">
          {title}
        </h2>

        <p className="mt-1 text-sm leading-6 text-zinc-500">
          {description}
        </p>
      </div>
    </div>
  );
});

/* =========================================
   SETTING ROW
========================================= */

const SettingRow = memo(function SettingRow({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <div
      className="
        flex flex-col gap-4
        border-b border-white/[0.06] py-5
        last:border-b-0 last:pb-0
        sm:flex-row sm:items-center
        sm:justify-between
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <Icon
          size={19}
          strokeWidth={1.8}
          className="mt-0.5 shrink-0 text-zinc-400"
        />

        <div>
          <p className="text-sm font-medium text-zinc-200">
            {title}
          </p>

          <p className="mt-1 text-xs leading-5 text-zinc-500">
            {description}
          </p>
        </div>
      </div>

      <div className="shrink-0 sm:min-w-[190px]">
        {children}
      </div>
    </div>
  );
});

/* =========================================
   SELECT
========================================= */

const SettingsSelect = memo(function SettingsSelect({
  id,
  value,
  onChange,
  options,
}) {
  return (
    <div className="relative w-full">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="
          h-11 w-full cursor-pointer appearance-none
          rounded-xl border border-white/10
          bg-[#0B110E] px-4 pr-10
          text-sm text-white outline-none
          transition-colors
          hover:border-white/20
          focus:border-[#A3FF12]/60
        "
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-[#101713] text-white"
          >
            {option.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={17}
        className="
          pointer-events-none absolute right-3
          top-1/2 -translate-y-1/2 text-zinc-500
        "
      />
    </div>
  );
});

/* =========================================
   ACCESSIBLE SWITCH
========================================= */

const ToggleSwitch = memo(function ToggleSwitch({
  id,
  checked,
  onChange,
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-label="Reduce animations"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`
        relative h-7 w-12 rounded-full
        border transition-colors duration-200
        focus-visible:outline-2
        focus-visible:outline-offset-4
        focus-visible:outline-[#A3FF12]
        ${
          checked
            ? "border-[#A3FF12] bg-[#A3FF12]"
            : "border-white/15 bg-white/10"
        }
      `}
    >
      <span
        className={`
          absolute top-1/2 h-5 w-5
          -translate-y-1/2 rounded-full
          transition-transform duration-200
          ${
            checked
              ? "translate-x-[23px] bg-black"
              : "translate-x-[3px] bg-zinc-400"
          }
        `}
      />
    </button>
  );
});

/* =========================================
   SOURCE LINK
========================================= */

const SourceLink = memo(function SourceLink({
  title,
  description,
  href,
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="
        group flex items-center justify-between
        gap-4 rounded-xl border border-white/[0.06]
        bg-white/[0.02] p-4
        transition-colors duration-150
        hover:border-[#A3FF12]/25
        hover:bg-[#A3FF12]/[0.03]
      "
    >
      <div>
        <p className="text-sm font-medium text-zinc-200">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-zinc-500">
          {description}
        </p>
      </div>

      <ExternalLink
        size={17}
        className="
          shrink-0 text-zinc-600
          transition-colors
          group-hover:text-[#A3FF12]
        "
      />
    </a>
  );
});

/* =========================================
   SETTINGS PAGE
========================================= */

function Settings() {
  const [preferences, setPreferences] = useState(
    getPreferences
  );

  const [status, setStatus] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  /* Apply current preferences */

  useEffect(() => {
    applyPreferences(preferences);
  }, [preferences]);

  /* Synchronize another browser tab */

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key === PREFERENCES_KEY ||
        event.key === null
      ) {
        setPreferences(getPreferences());
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  /* Automatically dismiss status */

  useEffect(() => {
    if (!status) return;

    const timer = window.setTimeout(() => {
      setStatus(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [status]);

  const updatePreference = useCallback((key, value) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
    }));

    setConfirmReset(false);
    setStatus(null);
  }, []);

  function handleSave() {
    const saved = savePreferences(preferences);

    setStatus(
      saved
        ? {
            type: "success",
            message: "Preferences saved successfully.",
          }
        : {
            type: "error",
            message:
              "Could not save preferences. Browser storage may be unavailable.",
          }
    );
  }

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    const removed = resetPreferences();

    if (!removed) {
      setStatus({
        type: "error",
        message: "Could not reset saved preferences.",
      });

      return;
    }

    const defaults = { ...DEFAULT_PREFERENCES };

    setPreferences(defaults);
    applyPreferences(defaults);
    setConfirmReset(false);

    setStatus({
      type: "success",
      message: "Default preferences restored.",
    });
  }

  const temperatureOptions = [
    {
      value: "celsius",
      label: "Celsius (°C)",
    },
    {
      value: "fahrenheit",
      label: "Fahrenheit (°F)",
    },
  ];

  const cityOptions = [
    ...new Set([
      preferences.defaultCity,
      ...AVAILABLE_CITIES,
    ]),
  ].map((city) => ({
    value: city,
    label: city,
  }));

  return (
    <div
      className="
        climate-page mx-auto w-full
        max-w-[1200px] space-y-6
        pb-12 sm:space-y-7
      "
    >
      {/* =====================================
          PAGE HEADER
      ===================================== */}

      <header>
        <div className="mb-3 flex items-center gap-2">
          <Settings2 size={17} color={GREEN} />

          <p
            className="
              text-xs font-semibold
              tracking-[0.2em] text-[#A3FF12]
            "
          >
            PERSONALIZATION
          </p>
        </div>

        <h1
          className="
            text-3xl font-semibold
            tracking-tight text-white
            sm:text-4xl
          "
        >
          Settings
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-500">
          Customize your ClimateLens experience, manage
          display preferences and understand how
          environmental information is used.
        </p>
      </header>

      {/* =====================================
          PREFERENCE SUMMARY
      ===================================== */}

      <section className="grid gap-3 sm:grid-cols-3">
        <article className={`${CARD} p-5`}>
          <Thermometer
            size={21}
            className="text-[#A3FF12]"
          />

          <p className="mt-4 text-2xl font-semibold text-white">
            {preferences.temperatureUnit === "fahrenheit"
              ? "°F"
              : "°C"}
          </p>

          <p className="mt-1 text-xs text-zinc-500">
            Preferred temperature unit
          </p>
        </article>

        <article className={`${CARD} p-5`}>
          <MapPin
            size={21}
            className="text-[#A3FF12]"
          />

          <p className="mt-4 truncate text-2xl font-semibold text-white">
            {preferences.defaultCity}
          </p>

          <p className="mt-1 text-xs text-zinc-500">
            Preferred default city
          </p>
        </article>

        <article className={`${CARD} p-5`}>
          <Activity
            size={21}
            className="text-[#A3FF12]"
          />

          <p className="mt-4 text-2xl font-semibold text-white">
            {preferences.reducedMotion
              ? "Reduced"
              : "Standard"}
          </p>

          <p className="mt-1 text-xs text-zinc-500">
            Animation preference
          </p>
        </article>
      </section>

      {/* =====================================
          DISPLAY SETTINGS
      ===================================== */}

      <section className={`${CARD} p-5 sm:p-7`}>
        <SectionHeader
          icon={SlidersHorizontal}
          title="Display Preferences"
          description="Control how you prefer to view environmental information."
        />

        <div className="mt-5">
          <SettingRow
            icon={Thermometer}
            title="Temperature unit"
            description="Choose your preferred temperature measurement."
          >
            <SettingsSelect
              id="temperature-unit"
              value={preferences.temperatureUnit}
              onChange={(value) =>
                updatePreference("temperatureUnit", value)
              }
              options={temperatureOptions}
            />
          </SettingRow>

          <SettingRow
            icon={MapPin}
            title="Default city"
            description="Choose your preferred starting city for future dashboard integration."
          >
            <SettingsSelect
              id="default-city"
              value={preferences.defaultCity}
              onChange={(value) =>
                updatePreference("defaultCity", value)
              }
              options={cityOptions}
            />
          </SettingRow>

          <SettingRow
            icon={Activity}
            title="Reduce animations"
            description="Minimize CSS animations and transitions across ClimateLens."
          >
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className="text-xs text-zinc-500">
                {preferences.reducedMotion ? "Enabled" : "Disabled"}
              </span>

              <ToggleSwitch
                id="reduced-motion"
                checked={preferences.reducedMotion}
                onChange={(value) =>
                  updatePreference("reducedMotion", value)
                }
              />
            </div>
          </SettingRow>
        </div>

        {/* Temperature preview */}

        <div
          className="
            mt-6 rounded-xl border border-white/[0.06]
            bg-black/20 p-4
          "
        >
          <p className="text-xs uppercase tracking-wider text-zinc-600">
            Temperature display preview
          </p>

          <p
            className="
              mt-3 text-3xl font-semibold
              tabular-nums text-[#A3FF12]
            "
          >
            {formatTemperature(
              28,
              preferences.temperatureUnit
            )}
          </p>

          <p className="mt-2 text-xs leading-5 text-zinc-500">
            Example value: 28°C. This previews your
            preferred display unit.
          </p>
        </div>

        {/* Action buttons */}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="
              inline-flex min-h-11 items-center gap-2
              rounded-xl bg-[#A3FF12]
              px-5 py-2.5 text-sm font-semibold
              text-[#10170B]
              transition-colors
              hover:bg-[#B7FF55]
              active:scale-[0.98]
            "
          >
            <Save size={17} />
            Save preferences
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="
              inline-flex min-h-11 items-center gap-2
              rounded-xl border border-white/10
              px-5 py-2.5 text-sm text-zinc-400
              transition-colors
              hover:border-white/20 hover:text-white
            "
          >
            <RotateCcw size={17} />
            {confirmReset
              ? "Confirm reset"
              : "Reset preferences"}
          </button>

          {confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="
                min-h-11 rounded-xl px-4
                text-sm text-zinc-500
                hover:text-white
              "
            >
              Cancel
            </button>
          )}
        </div>

        {/* Status */}

        <div aria-live="polite">
          {status && (
            <div
              className={`
                mt-4 flex items-start gap-2
                rounded-xl p-3 text-sm
                ${
                  status.type === "success"
                    ? "bg-[#A3FF12]/10 text-[#A3FF12]"
                    : "bg-red-500/10 text-red-400"
                }
              `}
            >
              {status.type === "success" ? (
                <Check size={18} className="shrink-0" />
              ) : (
                <AlertCircle
                  size={18}
                  className="shrink-0"
                />
              )}

              <span>{status.message}</span>
            </div>
          )}
        </div>
      </section>

      {/* =====================================
          DATA MANAGEMENT
      ===================================== */}

      <section className={`${CARD} p-5 sm:p-7`}>
        <SectionHeader
          icon={Database}
          title="Data Management"
          description="Understand refresh behavior, cached data and browser storage."
        />

        <div className="mt-5">
          <SettingRow
            icon={RotateCcw}
            title="Manual data refresh"
            description="Use the refresh button inside supported climate sections to request updated data."
          >
            <div
              className="
                inline-flex items-center gap-2
                rounded-lg border border-[#A3FF12]/15
                bg-[#A3FF12]/[0.05] px-3 py-2
                text-xs text-[#A3FF12]
              "
            >
              <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />
              Manual refresh available
            </div>
          </SettingRow>

          <SettingRow
            icon={Zap}
            title="Request optimization"
            description="Individual climate services may reuse cached responses to reduce unnecessary API requests."
          >
            <span className="text-xs text-zinc-500">
              Service dependent
            </span>
          </SettingRow>

          <SettingRow
            icon={ShieldCheck}
            title="Local preferences"
            description="Your saved Settings preferences are stored in this browser, not a ClimateLens account."
          >
            <span className="text-xs text-zinc-500">
              Local browser storage
            </span>
          </SettingRow>
        </div>

        <div
          className="
            mt-6 flex items-start gap-3
            rounded-xl bg-white/[0.025] p-4
          "
        >
          <Info
            size={19}
            className="mt-0.5 shrink-0 text-zinc-500"
          />

          <p className="text-xs leading-6 text-zinc-500">
            Reset preferences only resets the Settings
            configuration. It does not automatically clear
            climate API caches, action planner progress or
            browser history.
          </p>
        </div>
      </section>

      {/* =====================================
          DATA SOURCES
      ===================================== */}

      <section className={`${CARD} p-5 sm:p-7`}>
        <SectionHeader
          icon={Globe2}
          title="Data Sources & Transparency"
          description="Explore the providers used by ClimateLens sections."
        />

        <div className="mt-6 space-y-3">
          <SourceLink
            title="Open-Meteo Weather"
            description="Weather and temperature data."
            href="https://open-meteo.com/"
          />

          <SourceLink
            title="Open-Meteo Air Quality"
            description="Air pollution and air-quality information."
            href="https://open-meteo.com/en/docs/air-quality-api"
          />

          <SourceLink
            title="World Bank Open Data"
            description="Population and demographic indicators."
            href="https://data.worldbank.org/"
          />
        </div>

        <p className="mt-5 text-xs leading-6 text-zinc-600">
          ClimateLens is an independent educational project.
          Data availability, coverage and update frequency
          depend on the original providers.
        </p>
      </section>

      {/* =====================================
          ABOUT
      ===================================== */}

      <section
        className="
          relative overflow-hidden rounded-2xl
          border border-[#A3FF12]/15
          bg-[#A3FF12]/[0.035] p-5 sm:p-7
        "
      >
        <div
          className="
            pointer-events-none absolute
            -right-12 -top-20 h-48 w-48
            rounded-full bg-[#A3FF12]/10 blur-3xl
          "
        />

        <div className="relative">
          <SectionHeader
            icon={Monitor}
            title="About ClimateLens"
            description="Earth intelligence through accessible environmental data."
          />

          <p className="mt-6 max-w-3xl text-sm leading-7 text-zinc-400">
            ClimateLens brings temperature, air quality,
            population, environmental insights and climate
            solutions into a single educational platform.
            Its goal is to make environmental information
            easier to explore and understand.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {[
              "Climate Intelligence",
              "Data Visualization",
              "Environmental Awareness",
              "Climate Action",
            ].map((item) => (
              <span
                key={item}
                className="
                  rounded-full border border-white/10
                  bg-black/10 px-3 py-1.5
                  text-xs text-zinc-400
                "
              >
                {item}
              </span>
            ))}
          </div>

          <div
            className="
              mt-6 flex flex-wrap items-center
              justify-between gap-3
              border-t border-white/[0.07] pt-5
            "
          >
            <p className="text-sm font-semibold text-white">
              Climate
              <span className="text-[#A3FF12]">Lens.</span>
            </p>

            <p className="text-xs text-zinc-600">
              EDUCATIONAL CLIMATE INTELLIGENCE
            </p>
          </div>
        </div>
      </section>

      <footer className="pb-4 text-center text-[11px] text-zinc-600">
        CLIMATELENS / SETTINGS & DATA TRANSPARENCY
      </footer>
    </div>
  );
}

export default memo(Settings);