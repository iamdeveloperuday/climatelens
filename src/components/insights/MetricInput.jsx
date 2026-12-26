import { memo } from "react";

const styles =
  "w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#A3FF12]/60";

function MetricInput({
  id,
  label,
  description,
  unit,
  value,
  onChange,
  min,
  max,
  step = "any",
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-white"
      >
        {label}
      </label>

      <p className="mt-1 min-h-[36px] text-xs leading-5 text-zinc-500">
        {description}
      </p>

      <div className="relative mt-4">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter value"
          className={`${styles} pr-28`}
        />

        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
          {unit}
        </span>
      </div>
    </div>
  );
}

export default memo(MetricInput);