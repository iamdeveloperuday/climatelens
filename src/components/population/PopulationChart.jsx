import { memo, useMemo, useState } from "react";
import { formatPopulation } from "../../services/populationApi";

function PopulationChart({ history }) {
  const [hover, setHover] = useState(null);

  const chart = useMemo(() => {
    const rows = history.filter(
      (item) => Number.isFinite(item.population)
    );

    if (!rows.length) return null;

    const width = 800;
    const height = 260;
    const pad = 35;

    const values = rows.map((r) => r.population);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const points = rows.map((row, index) => ({
      ...row,
      x:
        pad +
        (index / Math.max(rows.length - 1, 1)) *
          (width - pad * 2),
      y:
        height -
        pad -
        ((row.population - min) / range) *
          (height - pad * 2),
    }));

    return {
      points,
      path: points.map((p) => `${p.x},${p.y}`).join(" "),
    };
  }, [history]);

  if (!chart) return null;

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <h2 className="text-lg font-semibold">
        Population history
      </h2>

      <p className="mt-1 text-xs text-zinc-400">
        Annual population estimates
      </p>

      <div className="relative mt-6">
        <svg
          viewBox="0 0 800 260"
          className="w-full"
          role="img"
          aria-label="Historical population chart"
        >
          {[35, 95, 155, 225].map((y) => (
            <line
              key={y}
              x1="35"
              x2="765"
              y1={y}
              y2={y}
              stroke="currentColor"
              opacity=".1"
            />
          ))}

          <polyline
            points={chart.path}
            fill="none"
            stroke="#A3FF12"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {chart.points.map((point) => (
            <g key={point.year}>
              <circle
                cx={point.x}
                cy={point.y}
                r={hover?.year === point.year ? 7 : 4}
                fill="#A3FF12"
              />

              <circle
                cx={point.x}
                cy={point.y}
                r="14"
                fill="transparent"
                onPointerEnter={() => setHover(point)}
                onPointerDown={() => setHover(point)}
                className="cursor-pointer"
              />

              <text
                x={point.x}
                y="250"
                fontSize="12"
                textAnchor="middle"
                fill="currentColor"
                opacity=".6"
              >
                {point.year}
              </text>
            </g>
          ))}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-xl border border-white/10 bg-zinc-950 p-3 text-sm shadow-xl">
            <p className="text-zinc-400">{hover.year}</p>
            <p className="font-semibold text-[#A3FF12]">
              {formatPopulation(hover.population)}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex justify-between text-xs text-zinc-500">
        <span>
          {formatPopulation(chart.points[0].population)}
        </span>
        <span>
          {formatPopulation(
            chart.points[chart.points.length - 1].population
          )}
        </span>
      </div>
    </section>
  );
}

export default memo(PopulationChart);