import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  RefreshCw,
  Thermometer,
} from "lucide-react";

import ClimateHistory from "../components/ClimateHistory";
import ClimateComparison from "../components/ClimateComparison";
import TemperatureFinal from "../components/TemperatureFinal";

const REFRESH_COOLDOWN = 30_000;

export default function Temperature() {
  const [refreshVersion, setRefreshVersion] =
    useState(0);

  const [cooldown, setCooldown] =
    useState(false);

  const [lastRefresh, setLastRefresh] =
    useState(null);

  const timerRef = useRef(null);

  const handleRefresh = useCallback(() => {
    if (cooldown) return;

    setCooldown(true);

    setLastRefresh(
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );

    // Notify all temperature components once.
    setRefreshVersion(
      (previous) => previous + 1
    );

    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      setCooldown(false);
    }, REFRESH_COOLDOWN);
  }, [cooldown]);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className="space-y-8 pb-12 md:space-y-10">

      {/* PAGE HEADER */}

      <header className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#101714] p-5 md:flex-row md:items-center md:justify-between md:p-7">

        <div className="flex items-start gap-4">

          <div className="hidden shrink-0 rounded-xl bg-[#A3FF12]/10 p-3 sm:block">

            <Thermometer
              size={25}
              className="text-[#A3FF12]"
            />

          </div>

          <div>

            <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
              CLIMATE INTELLIGENCE
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Temperature
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
              Explore historical temperature records,
              discover warming and cooling patterns,
              compare cities and understand how
              temperatures have changed over time.
            </p>

          </div>

        </div>

        {/* SINGLE MANUAL REFRESH */}

        <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">

          <button
            type="button"
            onClick={handleRefresh}
            disabled={cooldown}
            aria-label="Refresh all temperature data"
            className="flex min-h-11 items-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-[#101714] transition-colors hover:bg-[#B5FF45] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >

            <RefreshCw
              size={17}
              className={
                cooldown
                  ? "animate-spin"
                  : ""
              }
            />

            {cooldown
              ? "Refresh requested"
              : "Refresh data"}

          </button>

          <p
            role="status"
            aria-live="polite"
            className="text-xs text-zinc-500"
          >
            {cooldown
              ? "Refresh requested · 30s cooldown"
              : lastRefresh
                ? `Last requested: ${lastRefresh}`
                : "Shared historical data · 2015–2025"}
          </p>

        </div>

      </header>

      {/* HISTORICAL ANALYSIS */}

      <ClimateHistory
        refreshVersion={refreshVersion}
      />

      <div className="h-px bg-white/[0.06]" />

      {/* CITY COMPARISON */}

      <ClimateComparison
        refreshVersion={refreshVersion}
      />

      <div className="h-px bg-white/[0.06]" />

      {/* EXTREMES, SUMMARY, REPORTS */}

      <TemperatureFinal
        refreshVersion={refreshVersion}
      />

    </div>
  );
}