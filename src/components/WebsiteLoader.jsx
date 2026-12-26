import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { getPreferences } from "../services/appPreferences";
import "./WebsiteLoader.css";

const NORMAL_DURATION = 4000;
const EXIT_START = 3800;
const REDUCED_DURATION = 300;

function createContourPaths() {
  const paths = [];
  const center = 150;
  const radius = 118;

  for (let index = 0; index < 28; index++) {
    const ratio = index / 27;
    const y = 32 + ratio * 236;
    const offset = y - center;
    const halfWidth =
      radius *
      Math.sqrt(
        Math.max(
          0,
          1 -
            (offset * offset) /
              (radius * radius)
        )
      );

    if (halfWidth < 8) continue;

    const left = center - halfWidth;
    const right = center + halfWidth;
    const wave =
      4 +
      Math.sin(index * 0.83) * 3;

    paths.push(
      `M ${left.toFixed(1)} ${y.toFixed(1)} ` +
        `C ${(left + halfWidth * 0.33).toFixed(1)} ${(y - wave).toFixed(1)}, ` +
        `${(left + halfWidth * 0.66).toFixed(1)} ${(y + wave).toFixed(1)}, ` +
        `${center.toFixed(1)} ${y.toFixed(1)} ` +
        `C ${(right - halfWidth * 0.66).toFixed(1)} ${(y - wave * 0.7).toFixed(1)}, ` +
        `${(right - halfWidth * 0.33).toFixed(1)} ${(y + wave * 0.9).toFixed(1)}, ` +
        `${right.toFixed(1)} ${y.toFixed(1)}`
    );
  }

  return paths;
}

function BreathingPlanet() {
  const contourPaths = useMemo(
    createContourPaths,
    []
  );

  return (
    <div
      className="website-loader__planet"
      aria-hidden="true"
    >
      <div className="website-loader__halo" />

      <svg
        className="website-loader__sphere"
        viewBox="0 0 300 300"
        role="presentation"
      >
        <defs>
          <clipPath id="climatelens-sphere-clip">
            <circle cx="150" cy="150" r="118" />
          </clipPath>

          <radialGradient
            id="climatelens-sphere-fill"
            cx="38%"
            cy="32%"
            r="72%"
          >
            <stop
              offset="0%"
              stopColor="#D4FF9C"
              stopOpacity="0.12"
            />
            <stop
              offset="58%"
              stopColor="#65744F"
              stopOpacity="0.065"
            />
            <stop
              offset="100%"
              stopColor="#090C09"
              stopOpacity="0"
            />
          </radialGradient>

          <linearGradient
            id="climatelens-contour"
            x1="10%"
            y1="20%"
            x2="90%"
            y2="82%"
          >
            <stop
              offset="0%"
              stopColor="#D4FF9C"
              stopOpacity="0.74"
            />
            <stop
              offset="55%"
              stopColor="#A8C97A"
              stopOpacity="0.38"
            />
            <stop
              offset="100%"
              stopColor="#65744F"
              stopOpacity="0.18"
            />
          </linearGradient>
        </defs>

        <g clipPath="url(#climatelens-sphere-clip)">
          <circle
            cx="150"
            cy="150"
            r="118"
            fill="url(#climatelens-sphere-fill)"
          />

          <g className="website-loader__contours">
            {contourPaths.map((path, index) => (
              <path
                key={path}
                d={path}
                fill="none"
                stroke="url(#climatelens-contour)"
                strokeWidth={
                  index % 7 === 0 ? 0.9 : 0.62
                }
                opacity={
                  index % 5 === 0 ? 0.82 : 0.58
                }
              />
            ))}
          </g>

          <ellipse
            cx="150"
            cy="150"
            rx="44"
            ry="118"
            fill="none"
            stroke="#D4FF9C"
            strokeOpacity="0.10"
            strokeWidth="0.55"
          />
          <ellipse
            cx="150"
            cy="150"
            rx="82"
            ry="118"
            fill="none"
            stroke="#E4E8D9"
            strokeOpacity="0.055"
            strokeWidth="0.55"
          />
        </g>

        <circle
          cx="150"
          cy="150"
          r="118"
          fill="none"
          stroke="#D4FF9C"
          strokeOpacity="0.16"
          strokeWidth="0.7"
        />
      </svg>

      <span className="website-loader__mark website-loader__mark--north" />
      <span className="website-loader__mark website-loader__mark--east" />
      <span className="website-loader__mark website-loader__mark--south" />
      <span className="website-loader__mark website-loader__mark--west" />
    </div>
  );
}

function getChapter(progress) {
  if (progress >= 100) {
    return {
      index: "01",
      lineOne: "THE EARTH NEVER STOPS.",
      lineTwo: "NEITHER SHOULD OUR AWARENESS.",
    };
  }

  if (progress < 25) {
    return {
      index: "01 / 04",
      lineOne: "OBSERVING",
      lineTwo: "THE ATMOSPHERE",
    };
  }

  if (progress < 50) {
    return {
      index: "02 / 04",
      lineOne: "UNDERSTANDING",
      lineTwo: "A CHANGING WORLD",
    };
  }

  if (progress < 75) {
    return {
      index: "03 / 04",
      lineOne: "CONNECTING",
      lineTwo: "ENVIRONMENTAL SIGNALS",
    };
  }

  return {
    index: "04 / 04",
    lineOne: "PREPARING",
    lineTwo: "THE CLIMATE EXPERIENCE",
  };
}

export default function WebsiteLoader({
  initialAppReady,
  onExitComplete,
}) {
  const loaderRef = useRef(null);
  const dismissedRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [minimumElapsed, setMinimumElapsed] =
    useState(false);

  useEffect(() => {
    const preferenceReduced =
      getPreferences().reducedMotion;
    const systemReduced =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
    const reducedMotion =
      preferenceReduced || systemReduced;

    const body = document.body;
    const html = document.documentElement;
    const previousBodyOverflow =
      body.style.overflow;
    const previousHtmlOverflow =
      html.style.overflow;
    const previousBodyPadding =
      body.style.paddingRight;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    const scrollbarWidth =
      window.innerWidth -
      document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      body.style.paddingRight =
        `${scrollbarWidth}px`;
    }

    let animationFrame;
    let minimumTimer;
    let leaveTimer;

    if (reducedMotion) {
      setProgress(100);
      minimumTimer = window.setTimeout(() => {
        setLeaving(true);
        setMinimumElapsed(true);
      }, REDUCED_DURATION);
    } else {
      const startedAt =
        performance.now();

      const updateProgress = (now) => {
        const elapsed =
          now - startedAt;
        const nextProgress =
          elapsed >= EXIT_START
            ? 100
            : Math.min(
                99,
                Math.floor(
                  (elapsed /
                    EXIT_START) *
                    100
                )
              );

        setProgress((current) =>
          current === nextProgress
            ? current
            : nextProgress
        );

        if (elapsed < EXIT_START) {
          animationFrame =
            window.requestAnimationFrame(
              updateProgress
            );
        }
      };

      animationFrame =
        window.requestAnimationFrame(
          updateProgress
        );

      leaveTimer = window.setTimeout(() => {
        setLeaving(true);
      }, EXIT_START);

      minimumTimer = window.setTimeout(() => {
        setMinimumElapsed(true);
      }, NORMAL_DURATION);
    }

    let pointerFrame;
    let pointerListener;

    if (
      !reducedMotion &&
      window.matchMedia(
        "(pointer: fine)"
      ).matches &&
      loaderRef.current
    ) {
      pointerListener = (event) => {
        if (pointerFrame) return;

        pointerFrame =
          window.requestAnimationFrame(() => {
            const bounds =
              loaderRef.current?.getBoundingClientRect();

            if (!bounds) {
              pointerFrame = undefined;
              return;
            }

            const x =
              (event.clientX -
                bounds.left) /
              bounds.width -
              0.5;
            const y =
              (event.clientY -
                bounds.top) /
              bounds.height -
              0.5;

            loaderRef.current.style.setProperty(
              "--pointer-x",
              x.toFixed(3)
            );
            loaderRef.current.style.setProperty(
              "--pointer-y",
              y.toFixed(3)
            );
            pointerFrame = undefined;
          });
      };

      window.addEventListener(
        "pointermove",
        pointerListener,
        { passive: true }
      );
    }

    return () => {
      if (animationFrame) {
        window.cancelAnimationFrame(
          animationFrame
        );
      }
      if (pointerFrame) {
        window.cancelAnimationFrame(
          pointerFrame
        );
      }
      if (pointerListener) {
        window.removeEventListener(
          "pointermove",
          pointerListener
        );
      }
      window.clearTimeout(
        minimumTimer
      );
      window.clearTimeout(
        leaveTimer
      );

      body.style.overflow =
        previousBodyOverflow;
      html.style.overflow =
        previousHtmlOverflow;
      body.style.paddingRight =
        previousBodyPadding;
    };
  }, []);

  useEffect(() => {
    if (
      dismissedRef.current ||
      !minimumElapsed ||
      !initialAppReady
    ) {
      return;
    }

    dismissedRef.current = true;
    onExitComplete();
  }, [
    initialAppReady,
    minimumElapsed,
    onExitComplete,
  ]);

  const chapter = getChapter(progress);

  return (
    <div
      ref={loaderRef}
      className={`website-loader ${
        leaving
          ? "website-loader--leaving"
          : ""
      }`}
      role="status"
      aria-live="polite"
      aria-label="The Planet Is Breathing"
    >
      <header className="website-loader__header">
        <p className="website-loader__wordmark">
          CLIMATELENS.
        </p>
        <p className="website-loader__designation">
          INDEPENDENT CLIMATE INTELLIGENCE
        </p>
      </header>

      <main className="website-loader__composition">
        <BreathingPlanet />

        <div className="website-loader__title">
          <p>EVERY DEGREE</p>
          <p>TELLS A STORY.</p>
        </div>
      </main>

      <footer className="website-loader__footer">
        <div className="website-loader__progress-area">
          <div
            className="website-loader__progress-line"
            aria-hidden="true"
          >
            <span
              style={{
                transform:
                  `scaleX(${progress / 100})`,
              }}
            />
          </div>

          <div className="website-loader__progress-meta">
            <div
              className="website-loader__chapter"
              key={chapter.index}
            >
              <p className="website-loader__chapter-index">
                {chapter.index}
              </p>
              <p>
                {chapter.lineOne}
                <br />
                {chapter.lineTwo}
              </p>
            </div>

            <div className="website-loader__percentage">
              <span>{progress}</span>
              <small>%</small>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
