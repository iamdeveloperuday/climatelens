import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  Download,
  Loader2,
  RefreshCw,
  Users,
} from "lucide-react";

import CountrySearch from "../components/population/CountrySearch";
import PopulationStats from "../components/population/PopulationStats";
import PopulationChart from "../components/population/PopulationChart";
import PopulationRanking from "../components/population/PopulationRanking";
import PopulationComparison from "../components/population/PopulationComparison";
import PopulationInsights from "../components/population/PopulationInsights";

import {
  getCountries,
  getPopulation,
  getPopulationRanking,
} from "../services/populationApi";

const DEFAULT_COUNTRY = {
  code: "NPL",
  name: "Nepal",
};

export default function Population() {
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [countries, setCountries] = useState([]);
  const [history, setHistory] = useState([]);
  const [ranking, setRanking] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;

    getCountries()
      .then((result) => {
        if (active) setCountries(result);
      })
      .catch(() => {
        if (active) {
          setCountries([
            DEFAULT_COUNTRY,
            { code: "IND", name: "India" },
            { code: "CHN", name: "China" },
            { code: "USA", name: "United States" },
          ]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const force = refreshVersion > 0;

    setLoading(true);
    setError("");

    Promise.allSettled([
      getPopulation(country.code, force),
      getPopulationRanking(force),
    ]).then(([populationResult, rankingResult]) => {
      if (!active) return;

      if (populationResult.status === "fulfilled") {
        setHistory(populationResult.value);

        if (!populationResult.value.length) {
          setError("No population records are available.");
        }
      } else {
        setHistory([]);
        setError(
          populationResult.reason?.message ||
            "Unable to load population data."
        );
      }

      if (rankingResult.status === "fulfilled") {
        setRanking(rankingResult.value);
      }

      setLoading(false);
      setRefreshing(false);
    });

    return () => {
      active = false;
    };
  }, [country.code, refreshVersion]);

  const latest = useMemo(
    () =>
      [...history]
        .reverse()
        .find((item) => Number.isFinite(item.population)),
    [history]
  );

  const selectCountry = useCallback((next) => {
    setHistory([]);
    setError("");
    setCountry(next);
  }, []);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRefreshVersion((value) => value + 1);
  }, []);

  const downloadCSV = useCallback(() => {
    if (!history.length) return;

    const header =
      "Year,Population,Growth Percent,Density per km2,Urban Percent";

    const rows = history.map((item) =>
      [
        item.year,
        item.population ?? "",
        item.growth ?? "",
        item.density ?? "",
        item.urban ?? "",
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `${country.code}-population-history.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  }, [history, country.code]);

  return (
    <div className="climate-page mx-auto w-full max-w-[1600px] space-y-6">
      {/* HEADER */}
      <header>
        <p className="text-xs font-medium tracking-[0.22em] text-[#A3FF12]">
          HUMAN IMPACT INTELLIGENCE
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#A3FF12]/10 p-3">
              <Users className="text-[#A3FF12]" size={28} />
            </div>

            <div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Population
              </h1>

              <p className="mt-1 text-sm text-zinc-400">
                Understand people, urbanization and environmental pressure.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>

            <button
              type="button"
              onClick={downloadCSV}
              disabled={!history.length}
              className="flex items-center gap-2 rounded-xl bg-[#A3FF12] px-4 py-3 text-sm font-medium text-black transition hover:bg-[#baff54] disabled:opacity-40"
            >
              <Download size={17} />
              CSV
            </button>
          </div>
        </div>
      </header>

      {/* COUNTRY */}
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
        <CountrySearch
          countries={countries}
          value={country}
          onChange={selectCountry}
        />

        <div className="text-sm text-zinc-400">
          Exploring:{" "}
          <span className="font-medium text-white">
            {country.name}
          </span>

          {latest && (
            <span className="ml-3 text-xs text-zinc-500">
              Latest population year: {latest.year}
            </span>
          )}
        </div>
      </section>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <AlertCircle size={20} className="shrink-0" />
          <div>
            <p>{error}</p>
            <p className="mt-1 text-xs opacity-75">
              Try the Refresh button after a short wait.
            </p>
          </div>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center gap-4">
          <Loader2
            size={36}
            className="animate-spin text-[#A3FF12]"
          />

          <p className="text-sm text-zinc-400">
            Loading {country.name} population intelligence…
          </p>
        </div>
      ) : latest ? (
        <>
          {/* STATS */}
          <PopulationStats data={latest} />

          {/* CHART + RANKING */}
          <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
            <PopulationChart history={history} />
            <PopulationRanking ranking={ranking} />
          </div>

          {/* COMPARISON */}
          <PopulationComparison
            countries={countries}
            primary={country}
            primaryData={latest}
          />

          {/* INSIGHTS */}
          <PopulationInsights
            data={latest}
            country={country.name}
          />

          {/* DATA TABLE */}
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/60">
            <div className="p-5">
              <h2 className="text-lg font-semibold">
                Historical population records
              </h2>

              <p className="mt-1 text-xs text-zinc-400">
                {history.length} available annual records
              </p>
            </div>

            <div className="max-h-[450px] overflow-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="sticky top-0 bg-zinc-900 text-zinc-400">
                  <tr>
                    <th className="p-4">Year</th>
                    <th className="p-4">Population</th>
                    <th className="p-4">Growth</th>
                    <th className="p-4">Density</th>
                    <th className="p-4">Urban %</th>
                  </tr>
                </thead>

                <tbody>
                  {[...history].reverse().map((row) => (
                    <tr
                      key={row.year}
                      className="border-t border-white/5 hover:bg-white/[0.03]"
                    >
                      <td className="p-4">{row.year}</td>

                      <td className="p-4 text-[#A3FF12]">
                        {row.population?.toLocaleString() ?? "N/A"}
                      </td>

                      <td className="p-4">
                        {row.growth != null
                          ? `${row.growth.toFixed(2)}%`
                          : "N/A"}
                      </td>

                      <td className="p-4">
                        {row.density != null
                          ? row.density.toFixed(1)
                          : "N/A"}
                      </td>

                      <td className="p-4">
                        {row.urban != null
                          ? `${row.urban.toFixed(1)}%`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        !error && (
          <div className="rounded-2xl border border-white/10 p-8 text-center text-zinc-400">
            No population information available.
          </div>
        )
      )}

      {/* METHODOLOGY */}
      <footer className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5">
        <h2 className="font-semibold">Data methodology</h2>

        <div className="mt-3 space-y-2 text-sm leading-6 text-zinc-400">
          <p>
            Source: World Bank Open Data API.
          </p>

          <p>
            Historical country indicators cover 2015–2025,
            where available. The ranking uses 2023 estimates.
            Availability and revisions depend on the source.
          </p>

          <p>
            Population density represents people per square
            kilometre of land area. Urban population is expressed
            as a percentage of the total population.
          </p>

          <p>
            Insights are generated using transparent JavaScript
            rules, not a generative AI model or official climate
            risk assessment.
          </p>

          <a
            href="https://data.worldbank.org/"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-[#A3FF12] hover:underline"
          >
            Explore World Bank Open Data ↗
          </a>
        </div>
      </footer>
    </div>
  );
}