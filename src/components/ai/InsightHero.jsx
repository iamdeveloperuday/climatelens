import { BrainCircuit, Sparkles } from "lucide-react";

export default function InsightHero() {
  return (
    <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60 p-6 md:p-9">
      <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#A3FF12]/10 blur-3xl" />

      <div className="relative">
        <div className="flex items-center gap-2 text-xs tracking-[0.2em] text-[#A3FF12]">
          <BrainCircuit size={17} />
          ENVIRONMENTAL INTELLIGENCE
        </div>

        <h1 className="mt-5 text-3xl font-semibold tracking-tight md:text-5xl">
          Understand your planet.
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400 md:text-base">
          Explore temperature, air pollution and population
          context through transparent, data-driven insights.
        </p>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-300">
          <Sparkles size={15} className="text-[#A3FF12]" />
          Rule-based intelligence
        </div>
      </div>
    </header>
  );
}