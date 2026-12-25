import {
  Globe2,
  LayoutDashboard,
  Map,
  Thermometer,
  Wind,
  Users,
  BrainCircuit,
  Leaf,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "map", label: "Global Map", icon: Map },
  { id: "temperature", label: "Temperature", icon: Thermometer },
  { id: "pollution", label: "Air Pollution", icon: Wind },
  { id: "population", label: "Population", icon: Users },
  { id: "ai", label: "AI Insights", icon: BrainCircuit },
  { id: "solutions", label: "Climate Solutions", icon: Leaf },
];

export default function Sidebar({
  activePage,
  setActivePage,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  return (
    <>
      {/* Mobile toggle */}
      <button
        type="button"
        onClick={() => {
          setCollapsed(false);
          setMobileOpen(!mobileOpen);
        }}
        className="fixed top-4 left-4 z-50 rounded-xl border border-white/10 bg-[#111916] p-3 text-white transition hover:bg-white/10 active:scale-95 md:hidden"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-40 flex h-dvh flex-col
          overflow-hidden border-r border-white/[0.08]
          bg-[#0B1210] text-white transition-all duration-300
          ${collapsed ? "md:w-[88px]" : "md:w-[260px]"}
          ${mobileOpen ? "w-[260px] translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        {/* Logo */}
        <div
          className={`flex h-[90px] shrink-0 items-center px-5 ${
            collapsed ? "md:justify-center md:px-0" : ""
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A3FF12] text-black transition-transform hover:rotate-6">
            <Globe2 size={25} strokeWidth={2} />
          </div>

          <div
            className={`ml-3 whitespace-nowrap ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            <h1 className="text-xl font-bold tracking-tight">
              Climate<span className="text-[#A3FF12]">Lens.</span>
            </h1>

            <p className="mt-1 text-[10px] tracking-[0.16em] text-zinc-500">
              EARTH INTELLIGENCE
            </p>
          </div>
        </div>

        <div className="mx-5 shrink-0 border-t border-white/[0.07]" />

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-5"
        >
          <p
            className={`mb-3 shrink-0 px-3 text-[10px] font-semibold tracking-[0.18em] text-zinc-500 ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            EXPLORE CLIMATE
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            return (
              <button
                type="button"
                key={item.id}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  setActivePage(item.id);
                  setMobileOpen(false);
                }}
                className={`
                  relative flex h-[50px] w-full shrink-0 items-center
                  gap-3 rounded-xl px-3 text-left transition-all duration-200
                  focus-visible:outline-2 focus-visible:outline-[#A3FF12]
                  ${collapsed ? "md:justify-center" : ""}
                  ${
                    isActive
                      ? "bg-[#A3FF12]/10 text-[#A3FF12]"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                  }
                `}
              >
                {isActive && (
                  <span className="absolute left-0 h-6 w-[3px] rounded-full bg-[#A3FF12]" />
                )}

                <Icon
                  size={21}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className="shrink-0"
                />

                <span
                  className={`whitespace-nowrap text-sm font-medium ${
                    collapsed ? "md:hidden" : ""
                  }`}
                >
                  {item.label}
                </span>

                {isActive && (
                  <span
                    className={`ml-auto h-1.5 w-1.5 rounded-full bg-[#A3FF12] shadow-[0_0_10px_#A3FF12] ${
                      collapsed ? "md:hidden" : ""
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="shrink-0 border-t border-white/[0.07] p-3">
          <div
            className={`mb-4 hidden rounded-xl border border-[#A3FF12]/15 bg-[#A3FF12]/[0.04] p-3 lg:block ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#A3FF12]" />

              <span className="text-xs font-medium text-[#A3FF12]">
                Climate Intelligence
              </span>
            </div>

            <p className="mt-2 text-[11px] text-zinc-500">
              Understand the changing planet through data.
            </p>
          </div>

          <button
            type="button"
            title="Settings"
            aria-label="Settings"
            onClick={() => {
              setActivePage("settings");
              setMobileOpen(false);
            }}
            className={`
              flex h-12 w-full items-center gap-3 rounded-xl px-3
              transition hover:bg-white/[0.05] hover:text-white
              ${collapsed ? "md:justify-center" : ""}
              ${
                activePage === "settings"
                  ? "bg-[#A3FF12]/10 text-[#A3FF12]"
                  : "text-zinc-400"
              }
            `}
          >
            <Settings size={21} strokeWidth={1.8} />

            <span
              className={`text-sm ${
                collapsed ? "md:hidden" : ""
              }`}
            >
              Settings
            </span>
          </button>

          {/* Desktop collapse */}
          <button
            type="button"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
            className={`
              mt-2 hidden h-12 w-full items-center gap-3 rounded-xl
              px-3 text-zinc-500 transition hover:bg-white/[0.05]
              hover:text-white md:flex
              ${collapsed ? "justify-center" : ""}
            `}
          >
            {collapsed ? (
              <ChevronRight size={21} />
            ) : (
              <>
                <ChevronLeft size={21} />
                <span className="text-sm">
                  Collapse sidebar
                </span>
              </>
            )}
          </button>

          <p
            className={`px-3 pt-3 text-[10px] text-zinc-600 ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            CLIMATELENS © 2026
          </p>
        </div>
      </aside>
    </>
  );
}