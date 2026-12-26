import { memo, useMemo, useState } from "react";
import {
  Activity,
  Calculator,
  RotateCcw,
} from "lucide-react";

const initialValues = {
  energy: 0,
  transport: 0,
  waste: 0,
  water: 0,
};

function ImpactEstimator({ factors }) {
  const [values, setValues] = useState(initialValues);

  const result = useMemo(() => {
    return Object.entries(factors).reduce(
      (total, [key, factor]) => {
        return (
          total +
          Math.min(
            values[key] * factor.points,
            factor.max
          )
        );
      },
      0
    );
  }, [values, factors]);

  function updateValue(key, value) {
    setValues((previous) => ({
      ...previous,
      [key]: Number(value),
    }));
  }

  const label =
    result >= 75
      ? "Strong action engagement"
      : result >= 40
        ? "Growing action engagement"
        : result > 0
          ? "Getting started"
          : "No actions entered";

  return (
    <section className="rounded-3xl border border-white/10 bg-[#111311] p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
          <Calculator size={23} />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">
            Action Impact Estimator
          </h2>

          <p className="mt-1 text-xs text-zinc-500">
            Estimate your monthly action engagement.
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          {Object.entries(factors).map(([key, factor]) => (
            <div key={key}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <label
                  htmlFor={`impact-${key}`}
                  className="text-sm text-zinc-300"
                >
                  {factor.label}
                </label>

                <span className="text-sm tabular-nums text-[#A3FF12]">
                  {values[key]}
                </span>
              </div>

              <input
                id={`impact-${key}`}
                type="range"
                min="0"
                max="10"
                step="1"
                value={values[key]}
                onChange={(event) =>
                  updateValue(key, event.target.value)
                }
                className="w-full accent-[#A3FF12]"
              />

              <p className="mt-1 text-xs text-zinc-600">
                0–10 {factor.unit}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl bg-black/20 p-6 text-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#242924"
                strokeWidth="8"
              />

              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#A3FF12"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${result * 3.14159} 314.159`}
                className="transition-all duration-500"
              />
            </svg>

            <div>
              <p className="text-4xl font-semibold tabular-nums text-white">
                {result}
                <span className="text-lg text-zinc-500">
                  /100
                </span>
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Action score
              </p>
            </div>
          </div>

          <p
            aria-live="polite"
            className="mt-5 text-sm font-medium text-[#A3FF12]"
          >
            {label}
          </p>

          <button
            type="button"
            onClick={() => setValues(initialValues)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs text-zinc-400 transition hover:text-white"
          >
            <RotateCcw size={14} />
            Reset estimator
          </button>
        </div>
      </div>

      <div className="mt-6 flex gap-2 rounded-xl bg-white/[0.03] p-4">
        <Activity
          size={17}
          className="mt-0.5 shrink-0 text-[#A3FF12]"
        />

        <p className="text-xs leading-5 text-zinc-500">
          Illustrative engagement score based on action
          frequency. It does not measure carbon emissions,
          environmental damage or verified savings.
        </p>
      </div>
    </section>
  );
}

export default memo(ImpactEstimator);