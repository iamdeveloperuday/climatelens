import { memo } from "react";
import { ArrowDownRight, Leaf, Sparkles } from "lucide-react";

function SolutionsHero() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#101511] p-6 sm:p-9">
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#A3FF12]/10 blur-3xl" />

      <div className="relative">
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#A3FF12]">
          <Leaf size={15} />
          ACTION INTELLIGENCE
        </div>

        <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
          A better planet
          <span className="block text-[#A3FF12]">
            starts with action.
          </span>
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
          Explore practical climate solutions, understand their
          potential benefits and build your own environmental
          action plan.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#explore-solutions"
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#b8ff54]"
          >
            Explore solutions
            <ArrowDownRight size={17} />
          </a>

          <a
            href="#action-planner"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-white transition hover:bg-white/5"
          >
            <Sparkles size={16} />
            Create action plan
          </a>
        </div>
      </div>
    </section>
  );
}

export default memo(SolutionsHero);