import { memo } from "react";
import {
  ChevronDown,
  Info,
  ShieldCheck,
} from "lucide-react";

function SolutionsMethodology() {
  return (
    <details className="group rounded-2xl border border-white/10 bg-[#111311] p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="flex items-center gap-3 text-sm font-medium text-white">
          <Info size={20} className="text-[#A3FF12]" />
          Methodology & Data Transparency
        </span>

        <ChevronDown
          size={20}
          className="text-zinc-500 transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="mt-6 space-y-5 text-sm leading-7 text-zinc-400">
        <div>
          <h3 className="font-medium text-white">
            Solution library
          </h3>

          <p className="mt-1">
            The solutions are predefined educational examples.
            Their difficulty and potential impact labels are
            qualitative, not measured environmental outcomes.
          </p>
        </div>

        <div>
          <h3 className="font-medium text-white">
            Local recommendations
          </h3>

          <p className="mt-1">
            The section reuses ClimateLens's existing climate
            intelligence service. Suggestions depend on
            available temperature, humidity and US AQI data.
            Missing values are displayed as unavailable.
          </p>
        </div>

        <div>
          <h3 className="font-medium text-white">
            Action score
          </h3>

          <p className="mt-1">
            The estimator assigns illustrative points to
            action frequency, with a maximum score of 100.
            It is not a carbon footprint or emissions
            reduction calculation.
          </p>
        </div>

        <div>
          <h3 className="font-medium text-white">
            Personal progress
          </h3>

          <p className="mt-1">
            Planner completion is based on actions marked
            by the user. Progress is stored locally in
            the browser when storage is available.
          </p>
        </div>

        <div className="flex gap-3 rounded-xl bg-[#A3FF12]/5 p-4">
          <ShieldCheck
            size={20}
            className="mt-1 shrink-0 text-[#A3FF12]"
          />

          <p className="text-xs leading-6 text-zinc-500">
            ClimateLens does not verify personal actions or
            guarantee specific environmental savings.
            Consult reliable local guidance for practical
            implementation.
          </p>
        </div>
      </div>
    </details>
  );
}

export default memo(SolutionsMethodology);