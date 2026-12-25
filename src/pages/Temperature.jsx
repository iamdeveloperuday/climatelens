import ClimateHistory from "../components/ClimateHistory";
import ClimateComparison from "../components/ClimateComparison";
import TemperatureFinal from "../components/TemperatureFinal";

export default function Temperature() {
  return (
    <main className="space-y-10 pb-12">

      {/* Page header */}

      <div className="space-y-3">

        <p className="text-xs font-medium tracking-[0.2em] text-[#A3FF12]">
          CLIMATE INTELLIGENCE
        </p>

        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          Temperature
        </h1>

        <p className="max-w-3xl text-sm leading-7 text-zinc-400">
          Explore historical temperature records,
          discover warming and cooling patterns,
          compare cities, analyse climate risks
          and understand how temperatures have
          changed over time.
        </p>

      </div>

      {/* Historical temperature analysis */}

      <ClimateHistory />

      <div className="border-t border-white/[0.06]" />

      {/* Two-city climate comparison */}

      <ClimateComparison />

      <div className="border-t border-white/[0.06]" />

      {/* Final temperature features */}

      <TemperatureFinal />

    </main>
  );
}