import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Overview from "./pages/overview";
import GlobalMap from "./pages/GlobalMap";
import Temperature from "./pages/Temperature";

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

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080D0B] text-white">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main
        className={`
          min-h-screen px-6 pt-24
          transition-[margin] duration-300
          md:p-10
          ${collapsed ? "md:ml-[88px]" : "md:ml-[260px]"}
        `}
      >
        {activePage === "dashboard" ? (
          <Overview setActivePage={setActivePage} />
        ) : activePage === "map" ? (
          <GlobalMap />
        ) : activePage === "temperature" ? (
          <Temperature />
        ) : (
          <>
            <p className="mb-3 text-sm text-[#A3FF12]">
              CLIMATE INTELLIGENCE
            </p>

            <h1 className="text-4xl font-bold">
              {pageTitles[activePage]}
            </h1>

            <p className="mt-3 text-zinc-400">
              This section is coming soon.
            </p>
          </>
        )}
      </main>
    </div>
  );
}