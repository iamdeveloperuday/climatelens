import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";

import { Loader2 } from "lucide-react";
import Sidebar from "./components/Sidebar";
import WebsiteLoader from "./components/WebsiteLoader";

import {
  applyPreferences,
  getPreferences,
} from "./services/appPreferences";

// ==========================================
// LAZY LOADED PAGES
// ==========================================

const overviewModule =
  import("./pages/overview");
const Overview = lazy(() =>
  overviewModule
);
const GlobalMap = lazy(() => import("./pages/GlobalMap"));
const Temperature = lazy(() => import("./pages/Temperature"));
const AirPollution = lazy(() => import("./pages/AirPollution"));
const Population = lazy(() => import("./pages/Population"));
const AIInsights = lazy(() => import("./pages/AIInsights"));
const ClimateSolutions = lazy(() => import("./pages/ClimateSolutions"));
const Settings = lazy(() => import("./pages/Settings"));

// ==========================================
// PAGE CONFIGURATION
// ==========================================

const pageTitles = {
  dashboard: "Dashboard",
  map: "Global Map",
  temperature: "Temperature",
  pollution: "Air Pollution",
  population: "Population",
  ai: "AI Insights",
  solutions: "Climate Solutions",
  settings: "Settings",
};

// ==========================================
// PAGE LOADER
// ==========================================

function PageLoader() {
  return (
    <div
      className="
        flex min-h-[60vh]
        flex-col items-center justify-center
      "
      role="status"
      aria-busy="true"
    >
      <div className="relative">
        <div
          className="
            absolute inset-0
            rounded-full
            bg-[#A3FF12]/20
            blur-xl
          "
        />

        <Loader2
          size={34}
          className="
            relative animate-spin
            text-[#A3FF12]
          "
        />
      </div>

      <p className="mt-4 text-sm text-zinc-400">
        Loading climate intelligence...
      </p>
    </div>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  const [showWebsiteLoader, setShowWebsiteLoader] =
    useState(true);
  const [initialAppReady, setInitialAppReady] =
    useState(false);

  const [activePage, setActivePage] = useState("dashboard");

  const [collapsed, setCollapsed] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const finishWebsiteLoader = useCallback(() => {
    setShowWebsiteLoader(false);
  }, []);

  useEffect(() => {
    let active = true;

    Promise.resolve(overviewModule).then(
      () => {
        if (active) {
          setInitialAppReady(true);
        }
      },
      () => {
        if (active) {
          setInitialAppReady(true);
        }
      }
    );

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // NAVIGATION
  // ========================================

  const navigateTo = useCallback((page) => {
    if (!Object.hasOwn(pageTitles, page)) return;

    setActivePage(page);
    setMobileOpen(false);

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, []);

  // ========================================
  // MOBILE SIDEBAR
  // ========================================

  const openMobile = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  // ========================================
  // DESKTOP SIDEBAR
  // ========================================

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => !previous);
  }, []);

  // ========================================
  // INITIAL SETTINGS + CROSS-TAB SYNC
  // ========================================

  useEffect(() => {
    const syncPreferences = () => {
      try {
        applyPreferences(getPreferences());
      } catch (error) {
        console.warn(
          "ClimateLens preferences could not be applied.",
          error
        );
      }
    };

    syncPreferences();

    const handleStorage = () => {
      syncPreferences();
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  // ========================================
  // LOCK BACKGROUND SCROLL
  // ========================================

  useEffect(() => {
    if (!mobileOpen) return;

    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    return () => {
      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
    };
  }, [mobileOpen]);

  // ========================================
  // ESCAPE KEY
  // ========================================

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [mobileOpen]);

  // ========================================
  // RESPONSIVE SIDEBAR
  // ========================================

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 768px)"
    );

    const handleChange = (event) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    if (media.matches) {
      setMobileOpen(false);
    }

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener(
        "change",
        handleChange
      );
    };
  }, []);

  // ========================================
  // PAGE RENDERER
  // ========================================

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return (
          <Overview setActivePage={navigateTo} />
        );

      case "map":
        return <GlobalMap />;

      case "temperature":
        return <Temperature />;

      case "pollution":
        return <AirPollution />;

      case "population":
        return <Population />;

      case "ai":
        return <AIInsights />;

      case "solutions":
        return <ClimateSolutions />;

      case "settings":
        return <Settings />;

      default:
        return <Overview setActivePage={navigateTo} />;
    }
  };

  // ========================================
  // APPLICATION LAYOUT
  // ========================================

  return (
    <>
      {showWebsiteLoader && (
        <WebsiteLoader
          initialAppReady={initialAppReady}
          onExitComplete={finishWebsiteLoader}
        />
      )}

      <div
        className="
          min-h-screen
          bg-[#080D0B]
          text-white
        "
      >
      {/* SIDEBAR */}

      <Sidebar
        activePage={activePage}
        setActivePage={navigateTo}
        collapsed={collapsed}
        toggleCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        openMobile={openMobile}
        closeMobile={closeMobile}
      />

      {/* MAIN CONTENT */}

      <main
        id="main-content"
        className={`
          min-h-screen
          min-w-0

          px-4
          pb-10
          pt-[84px]

          md:px-8
          md:py-10

          transition-[margin]
          duration-300
          ease-out

          motion-reduce:transition-none

          ${
            collapsed
              ? "md:ml-[88px]"
              : "md:ml-[260px]"
          }
        `}
      >
        <Suspense fallback={<PageLoader />}>
          {renderPage()}
        </Suspense>
      </main>
      </div>
    </>
  );
}