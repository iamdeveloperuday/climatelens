import { memo, useMemo } from "react";
import {
  BrainCircuit,
  Leaf,
  Building2,
  Users,
  Info,
} from "lucide-react";

function PopulationInsights({ data, country }) {
  const insights = useMemo(() => {
    if (!data) return [];

    const result = [];

    if (Number.isFinite(data.growth)) {
      result.push({
        icon: Users,
        title: "Population growth",
        text:
          data.growth > 2
            ? `${country} has relatively fast annual population growth. Long-term planning for infrastructure and public services is important.`
            : data.growth < 0
              ? `${country} is experiencing population decline. Future resource and infrastructure needs may change.`
              : `${country} has annual population growth of ${data.growth.toFixed(2)}%.`,
      });
    }

    if (Number.isFinite(data.density)) {
      result.push({
        icon: Building2,
        title: "Population density",
        text:
          data.density > 500
            ? "High national population density makes sustainable land use and infrastructure planning especially important."
            : data.density > 100
              ? "Population density highlights the importance of efficient land and resource management."
              : "National population density is relatively low, although individual cities may be much more densely populated.",
      });
    }

    if (Number.isFinite(data.urban)) {
      result.push({
        icon: Leaf,
        title: "Urbanization and climate",
        text:
          data.urban > 60
            ? "A large urban population makes public transport, urban green spaces and heat-resilient buildings important climate considerations."
            : "Balanced urban development and resilient infrastructure can help communities prepare for climate-related challenges.",
      });
    }

    result.push({
      icon: Info,
      title: "Climate connection",
      text: "Population growth and urbanization can influence demand for water, energy, transport and housing. These indicators alone cannot establish environmental impact or causation.",
    });

    return result;
  }, [data, country]);

  if (!insights.length) return null;

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <div className="flex items-center gap-3">
        <BrainCircuit className="text-[#A3FF12]" size={23} />

        <div>
          <h2 className="text-lg font-semibold">
            Smart population insights
          </h2>
          <p className="text-xs text-zinc-400">
            Automated rule-based analysis
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {insights.map(({ icon: Icon, title, text }) => (
          <article
            key={title}
            className="rounded-xl border border-white/10 bg-black/20 p-4"
          >
            <Icon size={20} className="text-[#A3FF12]" />

            <h3 className="mt-3 font-medium">{title}</h3>

            <p className="mt-2 text-sm leading-6 text-zinc-400">
              {text}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default memo(PopulationInsights);