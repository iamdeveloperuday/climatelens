import {
  memo,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Check,
  ClipboardList,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

const STORAGE_KEY = "climatelens-action-plan-v1";

function readPlan(defaultActions) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (
        Array.isArray(parsed.actions) &&
        Array.isArray(parsed.completed)
      ) {
        return parsed;
      }
    }
  } catch {
    // Storage can be unavailable.
  }

  return {
    actions: defaultActions,
    completed: [],
  };
}

function ActionPlanner({
  defaultActions,
  onProgress,
}) {
  const [plan, setPlan] = useState(() =>
    readPlan(defaultActions)
  );

  const [input, setInput] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(plan)
      );
    } catch {
      // The planner still works without persistence.
    }
  }, [plan]);

  useEffect(() => {
    onProgress?.({
      completed: plan.completed.length,
      total: plan.actions.length,
    });
  }, [plan, onProgress]);

  const percentage = useMemo(() => {
    if (!plan.actions.length) return 0;

    return Math.round(
      (plan.completed.length / plan.actions.length) * 100
    );
  }, [plan]);

  function toggleAction(id) {
    setPlan((previous) => {
      const exists = previous.completed.includes(id);

      return {
        ...previous,
        completed: exists
          ? previous.completed.filter((item) => item !== id)
          : [...previous.completed, id],
      };
    });
  }

  function addAction(event) {
    event.preventDefault();

    const title = input.trim();

    if (!title) return;

    setPlan((previous) => ({
      ...previous,
      actions: [
        ...previous.actions,
        {
          id: globalThis.crypto?.randomUUID?.() ??
            `${Date.now()}-${Math.random()}`,
          title,
          category: "Custom",
          custom: true,
        },
      ],
    }));

    setInput("");
  }

  function deleteAction(id) {
    setPlan((previous) => ({
      actions: previous.actions.filter(
        (action) => action.id !== id
      ),
      completed: previous.completed.filter(
        (item) => item !== id
      ),
    }));
  }

  function resetProgress() {
    if (!plan.completed.length) return;

    if (
      window.confirm(
        "Reset completed actions? Your action list will remain."
      )
    ) {
      setPlan((previous) => ({
        ...previous,
        completed: [],
      }));
    }
  }

  return (
    <section
      id="action-planner"
      className="scroll-mt-24 rounded-3xl border border-white/10 bg-[#111311] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#A3FF12]/10 p-3 text-[#A3FF12]">
            <ClipboardList size={23} />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">
              Personal Action Planner
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              Build practical habits at your own pace.
            </p>
          </div>
        </div>

        <span className="text-3xl font-semibold tabular-nums text-[#A3FF12]">
          {percentage}%
        </span>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-zinc-500">
          <span>Action progress</span>

          <span>
            {plan.completed.length}/{plan.actions.length}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Completed climate actions"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="h-2 overflow-hidden rounded-full bg-white/5"
        >
          <div
            className="h-full rounded-full bg-[#A3FF12] transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      <form
        onSubmit={addAction}
        className="mt-6 flex gap-2"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={120}
          placeholder="Add your own climate action..."
          aria-label="New climate action"
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#A3FF12]/60"
        />

        <button
          type="submit"
          disabled={!input.trim()}
          aria-label="Add action"
          className="rounded-xl bg-[#A3FF12] px-4 text-black transition hover:bg-[#b8ff54] disabled:opacity-40"
        >
          <Plus size={21} />
        </button>
      </form>

      <div className="mt-5 space-y-2">
        {plan.actions.map((action) => {
          const checked = plan.completed.includes(action.id);

          return (
            <div
              key={action.id}
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-label={action.title}
                onClick={() => toggleAction(action.id)}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                  checked
                    ? "border-[#A3FF12] bg-[#A3FF12] text-black"
                    : "border-white/20 text-transparent"
                }`}
              >
                <Check size={16} />
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={`break-words text-sm ${
                    checked
                      ? "text-zinc-500 line-through"
                      : "text-zinc-200"
                  }`}
                >
                  {action.title}
                </p>

                <p className="mt-1 text-xs text-zinc-600">
                  {action.category}
                </p>
              </div>

              {action.custom && (
                <button
                  type="button"
                  onClick={() => deleteAction(action.id)}
                  aria-label={`Delete ${action.title}`}
                  className="rounded-lg p-2 text-zinc-600 transition hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={resetProgress}
        className="mt-6 inline-flex items-center gap-2 text-xs text-zinc-500 transition hover:text-white"
      >
        <RotateCcw size={14} />
        Reset progress
      </button>
    </section>
  );
}

export default memo(ActionPlanner);