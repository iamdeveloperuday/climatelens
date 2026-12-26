import {
  Lightbulb,
  CheckCircle2,
} from "lucide-react";

export default function Recommendations({ items }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
      <div className="flex items-center gap-2">
        <Lightbulb
          size={22}
          className="text-[#A3FF12]"
        />

        <h2 className="text-lg font-semibold">
          Recommended actions
        </h2>
      </div>

      <div className="mt-5 space-y-4">
        {items.map((item) => (
          <div
            key={item}
            className="flex items-start gap-3"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-[#A3FF12]"
            />

            <p className="text-sm leading-6 text-zinc-300">
              {item}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}