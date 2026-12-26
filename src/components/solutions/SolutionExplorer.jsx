import {
  memo,
  useCallback,
  useMemo,
  useState,
} from "react";

import CategoryFilter from "./CategoryFilter";
import SolutionCard from "./SolutionCard";

function SolutionExplorer({ solutions, categories }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  const changeCategory = useCallback((value) => {
    setCategory(value);
  }, []);

  const changeSearch = useCallback((value) => {
    setSearch(value);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return solutions.filter((solution) => {
      const matchesCategory =
        category === "All" ||
        solution.category === category;

      const searchable = [
        solution.title,
        solution.description,
        solution.category,
        ...solution.actions,
      ].join(" ").toLowerCase();

      return (
        matchesCategory &&
        (!query || searchable.includes(query))
      );
    });
  }, [solutions, category, search]);

  return (
    <section id="explore-solutions" className="scroll-mt-24">
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#A3FF12]">
          SOLUTION LIBRARY
        </p>

        <h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
          Explore practical solutions
        </h2>

        <p className="mt-2 text-sm text-zinc-500">
          Search and filter environmental actions.
        </p>
      </div>

      <CategoryFilter
        categories={categories}
        active={category}
        onChange={changeCategory}
        search={search}
        onSearch={changeSearch}
      />

      <p
        aria-live="polite"
        className="mb-4 mt-5 text-xs text-zinc-500"
      >
        Showing {filtered.length} of {solutions.length} solutions
      </p>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((solution) => (
            <SolutionCard
              key={solution.id}
              solution={solution}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">
          No solutions match your search.
        </div>
      )}
    </section>
  );
}

export default memo(SolutionExplorer);