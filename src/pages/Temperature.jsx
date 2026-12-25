import ClimateHistory from "../components/ClimateHistory";

export default function Temperature() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="mb-2 text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
          CLIMATE INTELLIGENCE
        </p>

        <h1 className="text-3xl font-semibold text-white">
          Temperature
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Explore historical temperature trends and understand
          how our climate is changing.
        </p>
      </div>

      {/* Historical temperature */}
      <ClimateHistory />
    </div>
  );
}