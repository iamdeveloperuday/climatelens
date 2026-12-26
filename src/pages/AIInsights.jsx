import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  BrainCircuit,
  Loader2,
} from "lucide-react";

import InsightHero from "../components/ai/InsightHero";

import IntelligenceStats from "../components/ai/IntelligenceStats";

import ClimateAnalyzer from "../components/ai/ClimateAnalyzer";

import InsightCard from "../components/ai/InsightCard";

import EnvironmentalScore from "../components/ai/EnvironmentalScore";

import Recommendations from "../components/ai/Recommendations";

import DataTransparency from "../components/ai/DataTransparency";

import {
  DEFAULT_CITY,
  getClimateIntelligence,
} from "../services/climateIntelligence";

export default function AIInsights() {
  const [city, setCity] = useState(DEFAULT_CITY);

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [request, setRequest] = useState(0);

  const lastRefresh = useRef(0);

  useEffect(() => {
    let active = true;

    const force = request !== lastRefresh.current;

    lastRefresh.current = request;

    setError("");

    getClimateIntelligence(city, { force })
      .then((result) => {
        if (!active) return;

        setData(result);
      })
      .catch((error) => {
        if (!active) return;

        setError(
          error.message ||
            "Unable to load climate intelligence."
        );
      })
      .finally(() => {
        if (!active) return;

        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      active = false;
    };
  }, [city, request]);

  const selectCity = useCallback((nextCity) => {
    setData(null);
    setError("");
    setLoading(true);
    setCity(nextCity);
  }, []);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRequest((previous) => previous + 1);
  }, []);

  return (
    <div className="climate-page mx-auto w-full max-w-[1600px] space-y-6">
      {/* HERO */}

      <InsightHero />

      {/* LOCATION ANALYZER */}

      <ClimateAnalyzer
        city={city}
        onSelect={selectCity}
        onRefresh={refresh}
        refreshing={refreshing}
      />

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <AlertCircle size={20} className="shrink-0" />

          <div>
            <p>{error}</p>

            <p className="mt-1 text-xs opacity-70">
              Retry after a short wait.
            </p>
          </div>
        </div>
      )}

      {/* LOADING */}

      {loading ? (
        <div
          role="status"
          className="flex min-h-[340px] flex-col items-center justify-center gap-4"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-[#A3FF12]/20 blur-xl" />

            <Loader2
              size={38}
              className="relative animate-spin text-[#A3FF12]"
            />
          </div>

          <p className="text-sm text-zinc-400">
            Analyzing environmental data...
          </p>
        </div>
      ) : data ? (
        <>
          {/* PARTIAL DATA WARNING */}

          {data.unavailable.length > 0 && (
            <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
              Unavailable: {data.unavailable.join(", ")}.
              Other available indicators are still displayed.
            </p>
          )}

          {/* STATS */}

          <IntelligenceStats data={data} />

          {/* AIR QUALITY INDICATOR */}

          <EnvironmentalScore data={data} />

          {/* GENERATED INSIGHTS */}

          <section>
            <div className="mb-4 flex items-center gap-2">
              <BrainCircuit
                size={22}
                className="text-[#A3FF12]"
              />

              <h2 className="text-xl font-semibold">
                Generated insights
              </h2>
            </div>

            {data.insights.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {data.insights.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-400">
                No indicators are currently available.
              </p>
            )}
          </section>

          {/* RECOMMENDATIONS */}

          <Recommendations
            items={data.recommendations}
          />

          {/* METHODOLOGY */}

          <DataTransparency
            updatedAt={data.updatedAt}
          />
        </>
      ) : (
        !error && (
          <div className="rounded-2xl border border-white/10 p-8 text-center text-zinc-400">
            No intelligence available.
          </div>
        )
      )}
    </div>
  );
}