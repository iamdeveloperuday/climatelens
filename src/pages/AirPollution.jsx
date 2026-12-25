import { memo } from "react";

import {
  Activity,
  Globe2,
  Wind,
} from "lucide-react";

import AirQualityDashboard from "../components/AirQualityDashboard";

const AirPollutionHeader = memo(
  function AirPollutionHeader() {
    return (
      <header className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />

              <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
                ATMOSPHERIC INTELLIGENCE
              </p>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">
              Air Pollution<span className="text-[#A3FF12]">.</span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400 md:text-base">
              Understand the invisible atmosphere
              around you. Explore global air quality
              estimates, pollutants, hourly patterns
              and environmental comparisons.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.04] px-5 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A3FF12]/10">
              <Wind
                size={21}
                className="text-[#A3FF12]"
              />
            </div>

            <div>
              <p className="text-sm font-medium text-white">
                Global atmosphere
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Environmental intelligence
              </p>
            </div>

            <Activity
              size={17}
              className="ml-3 text-[#A3FF12]"
            />
          </div>
        </div>

        <div className="h-px w-full bg-white/[0.07]" />
      </header>
    );
  }
);

const AirPollutionFooter = memo(
  function AirPollutionFooter() {
    return (
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] py-6">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Globe2 size={15} />

          <span>
            ClimateLens · Atmospheric Intelligence
          </span>
        </div>

        <p className="text-xs text-zinc-600">
          Environmental estimates for educational
          awareness.
        </p>
      </footer>
    );
  }
);

export default function AirPollution() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8">
      <AirPollutionHeader />

      <AirQualityDashboard />

      <AirPollutionFooter />
    </div>
  );
}