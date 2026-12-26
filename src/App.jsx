import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";

import { Loader2 } from "lucide-react";
import Sidebar from "./components/Sidebar";

const Overview = lazy(() => import("./pages/overview"));
const GlobalMap = lazy(() => import("./pages/GlobalMap"));
const Temperature = lazy(() => import("./pages/Temperature"));
const AirPollution = lazy(() => import("./pages/AirPollution"));
const Population = lazy(() => import("./pages/Population"));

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

// Population added here
const implementedPages = [
  "dashboard",
  "map",
  "temperature",
  "pollution",
  "population",
];

function PageLoader() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center"
      role="status"
      aria-busy="true"
    >
      <Loader2
        size={32}
        className="animate-spin text-[#A3FF12]"
      />

      <p className="mt-4 text-sm text-zinc-400">
        Loading climate intelligence...
      </p>
    </div>
  );
}

function ComingSoon({ title }) {
  return (
    <div>
      <p className="mb-3 text-sm tracking-widest text-[#A3FF12]">
        CLIMATE INTELLIGENCE
      </p>

      <h1 className="text-3xl font-semibold md:text-4xl">
        {title}
      </h1>

      <p className="mt-3 text-sm text-zinc-400">
        This section is coming soon.
      </p>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");

  const [collapsed, setCollapsed] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const navigateTo = useCallback((page) => {
    if (!pageTitles[page]) return;

    setActivePage(page);
    setMobileOpen(false);

    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }, []);

  const openMobile = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => !previous);
  }, []);

  // Lock background scrolling while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;

    const body = document.body;
    const previousOverflow = body.style.overflow;

    body.style.overflow = "hidden";

    return () => {
      body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Escape closes mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  // Automatically close mobile drawer on desktop
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");

    const handleChange = (event) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#080D0B] text-white">
      <Sidebar
        activePage={activePage}
        setActivePage={navigateTo}
        collapsed={collapsed}
        toggleCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        openMobile={openMobile}
        closeMobile={closeMobile}
      />

      <main
        id="main-content"
        className={`
          min-h-screen min-w-0
          px-4 pb-10 pt-[84px]
          md:px-8 md:py-10
          transition-[margin] duration-300
          motion-reduce:transition-none
          ${collapsed ? "md:ml-[88px]" : "md:ml-[260px]"}
        `}
      >
        <Suspense fallback={<PageLoader />}>
          {/* DASHBOARD */}
          {activePage === "dashboard" && (
            <Overview setActivePage={navigateTo} />
          )}

          {/* GLOBAL MAP */}
          {activePage === "map" && <GlobalMap />}

          {/* TEMPERATURE */}
          {activePage === "temperature" && (
            <Temperature />
          )}

          {/* AIR POLLUTION */}
          {activePage === "pollution" && (
            <AirPollution />
          )}

          {/* POPULATION — NEW */}
          {activePage === "population" && (
            <Population />
          )}

          {/* UPCOMING SECTIONS ONLY */}
          {!implementedPages.includes(activePage) && (
            <ComingSoon
              title={pageTitles[activePage] ?? "Unknown section"}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
}