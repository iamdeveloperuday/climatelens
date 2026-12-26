import {
  memo,
  useCallback,
  useState,
} from "react";

import SolutionsHero from "../components/solutions/SolutionsHero";
import SolutionsStats from "../components/solutions/SolutionsStats";
import SolutionExplorer from "../components/solutions/SolutionExplorer";
import ImpactEstimator from "../components/solutions/ImpactEstimator";
import ActionPlanner from "../components/solutions/ActionPlanner";
import CityRecommendations from "../components/solutions/CityRecommendations";
import SolutionsMethodology from "../components/solutions/SolutionsMethodology";

import {
  categories,
  solutions,
  impactFactors,
  plannerActions,
} from "../data/climateSolutions";

function ClimateSolutions() {
  const [progress, setProgress] = useState({
    completed: 0,
    total: plannerActions.length,
  });

  const updateProgress = useCallback((next) => {
    setProgress((previous) => {
      if (
        previous.completed === next.completed &&
        previous.total === next.total
      ) {
        return previous;
      }

      return next;
    });
  }, []);

  return (
    <main className="climate-page mx-auto w-full max-w-[1600px] space-y-6 pb-12 sm:space-y-8">
      <SolutionsHero />

      <SolutionsStats
        solutions={solutions}
        categories={categories}
        completed={progress.completed}
        total={progress.total}
      />

      <SolutionExplorer
        solutions={solutions}
        categories={categories}
      />

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ImpactEstimator factors={impactFactors} />

        <CityRecommendations />
      </div>

      <ActionPlanner
        defaultActions={plannerActions}
        onProgress={updateProgress}
      />

      <SolutionsMethodology />

      <footer className="border-t border-white/5 pt-5 text-xs leading-6 text-zinc-600">
        CLIMATELENS / CLIMATE SOLUTIONS

        <p>
          Education • Awareness • Practical environmental action
        </p>
      </footer>
    </main>
  );
}

export default memo(ClimateSolutions);