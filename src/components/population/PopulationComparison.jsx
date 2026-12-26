import { memo, useEffect, useMemo, useState } from "react";
import CountrySearch from "./CountrySearch";
import {
  formatPopulation,
  getPopulation,
} from "../../services/populationApi";

function PopulationComparison({
  countries,
  primary,
  primaryData,
}) {
  const [secondary, setSecondary] = useState({
    code: "IND",
    name: "India",
  });

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    getPopulation(secondary.code)
      .then((result) => {
        if (active) setHistory(result);
      })
      .catch(() => {
        if (active) {
          setHistory([]);
          setError("Comparison data unavailable.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [secondary.code]);

  const latest = useMemo(
    () =>
      [...history]
        .reverse()
        .find((item) => Number.isFinite(item.population)),
    [history]
  );

  const rows = [
    {
      title: "Population",
      a: formatPopulation(primaryData?.population),
      b: formatPopulation(latest?.population),
    },
    {
      title: "Density",
      a:
        primaryData?.density != null
          ? `${primaryData.density.toFixed(1)} / km²`
          : "N/A",
      b:
        latest?.density != null
          ? `${latest.density.toFixed(1)} / km²`
          : "N/A",
    },
    {
      title: "Urban population",
      a:
        primaryData?.urban != null
          ? `${primaryData.urban.toFixed(1)}%`
          : "N/A",
      b:
        latest?.urban != null
          ? `${latest.urban.toFixed(1)}%`
          : "N/A",
    },
    {
      title: "Growth",
      a:
        primaryData?.growth != null
          ? `${primaryData.growth.toFixed(2)}%`
          : "N/A",
      b:
        latest?.growth != null
          ? `${latest.growth.toFixed(2)}%`
          : "N/A",
    },
  ];

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Country comparison
          </h2>
          <p className="text-xs text-zinc-400">
            Compare population indicators
          </p>
        </div>

        <CountrySearch
          countries={countries}
          value={secondary}
          onChange={setSecondary}
        />
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-zinc-400">
          Loading comparison…
        </p>
      ) : error ? (
        <p className="mt-6 text-sm text-red-400">
          {error}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[400px] text-sm">
            <thead>
              <tr className="text-left text-zinc-400">
                <th className="py-3">Indicator</th>
                <th>{primary.name}</th>
                <th>{secondary.name}</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.title}
                  className="border-t border-white/10"
                >
                  <td className="py-4 text-zinc-400">
                    {row.title}
                  </td>
                  <td className="text-[#A3FF12]">
                    {row.a}
                  </td>
                  <td>{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default memo(PopulationComparison);