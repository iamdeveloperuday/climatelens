import { useEffect, useRef } from "react";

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
  ArrowUpRight,
} from "lucide-react";

const navigation = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "map",
    label: "Global Map",
    icon: Map,
  },
  {
    id: "temperature",
    label: "Temperature",
    icon: Thermometer,
  },
  {
    id: "pollution",
    label: "Air Pollution",
    icon: Wind,
  },
  {
    id: "population",
    label: "Population",
    icon: Users,
  },
  {
    id: "ai",
    label: "AI Insights",
    icon: BrainCircuit,
  },
  {
    id: "solutions",
    label: "Climate Solutions",
    icon: Leaf,
  },
];

function Brand({ compact = false }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className="
        flex h-10 w-10 shrink-0 items-center justify-center
        rounded-xl bg-[#A3FF12] text-[#10170B]
      "
      >
        <Globe2 size={23} strokeWidth={2} />
      </div>

      {!compact && (
        <div className="min-w-0">
          <p className="whitespace-nowrap text-lg font-bold leading-none tracking-tight">
            Climate
            <span className="text-[#A3FF12]">Lens.</span>
          </p>

          <p className="mt-1.5 whitespace-nowrap text-[9px] font-medium tracking-[0.18em] text-zinc-500">
            EARTH INTELLIGENCE
          </p>
        </div>
      )}
    </div>
  );
}

function NavigationItem({
  item,
  active,
  collapsed = false,
  mobile = false,
  onClick,
}) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      title={item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`
        group relative flex w-full items-center
        rounded-xl text-left
        transition-colors duration-150
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-[#A3FF12]
        ${mobile ? "h-[54px] gap-4 px-4" : "h-[50px] gap-3 px-3"}
        ${collapsed ? "md:justify-center" : ""}
        ${
          active
            ? "bg-[#A3FF12]/10 text-[#A3FF12]"
            : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
        }
      `}
    >
      {active && (
        <span
          className="
          absolute left-0 top-1/2 h-6 w-[3px]
          -translate-y-1/2 rounded-r-full
          bg-[#A3FF12]
        "
        />
      )}

      <Icon size={22} strokeWidth={active ? 2.1 : 1.8} className="shrink-0" />

      <span
        className={`
          flex-1 whitespace-nowrap text-sm font-medium
          ${collapsed ? "md:hidden" : ""}
        `}
      >
        {item.label}
      </span>

      {mobile && active && <ArrowUpRight size={17} className="shrink-0" />}

      {!mobile && active && (
        <span
          className={`
            h-1.5 w-1.5 shrink-0 rounded-full
            bg-[#A3FF12]
            ${collapsed ? "md:hidden" : ""}
          `}
        />
      )}
    </button>
  );
}

export default function Sidebar({
  activePage,
  setActivePage,
  collapsed,
  toggleCollapsed,
  mobileOpen,
  openMobile,
  closeMobile,
}) {
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previouslyOpen = useRef(false);

  // Move focus to the drawer when opening,
  // and return it to the menu button when closing.
  useEffect(() => {
    if (mobileOpen) {
      closeButtonRef.current?.focus();
    } else if (previouslyOpen.current) {
      menuButtonRef.current?.focus();
    }

    previouslyOpen.current = mobileOpen;
  }, [mobileOpen]);

  const currentTitle =
    navigation.find((item) => item.id === activePage)?.label ?? "Settings";

  return (
    <>
      {/* ============================
          MOBILE TOP HEADER
      ============================ */}

      <header
        className="
        climate-mobile-header
        fixed inset-x-0 top-0 z-30
        flex min-h-[68px] items-center justify-between
        border-b border-white/[0.07]
        bg-[#0B1210]
        px-4
        md:hidden
      "
      >
        <Brand />

        <button
          ref={menuButtonRef}
          type="button"
          onClick={openMobile}
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          aria-controls="mobile-climate-navigation"
          className="
            flex h-11 w-11 items-center justify-center
            rounded-xl border border-white/10
            bg-white/[0.04] text-white
            transition-colors duration-150
            active:bg-[#A3FF12]/15
            active:text-[#A3FF12]
            focus-visible:outline-2
            focus-visible:outline-[#A3FF12]
          "
        >
          <Menu size={23} strokeWidth={1.9} />
        </button>
      </header>

      {/* ============================
          DESKTOP SIDEBAR
      ============================ */}

      <aside
        className={`
          fixed left-0 top-0 z-40
          hidden h-dvh flex-col
          border-r border-white/[0.07]
          bg-[#0B1210]
          transition-[width] duration-300
          motion-reduce:transition-none
          md:flex
          ${collapsed ? "w-[88px]" : "w-[260px]"}
        `}
      >
        <div
          className={`
            flex h-[90px] shrink-0 items-center
            border-b border-white/[0.06]
            px-5
            ${collapsed ? "justify-center px-0" : ""}
          `}
        >
          <Brand compact={collapsed} />
        </div>

        <nav
          aria-label="Desktop navigation"
          className="
            flex min-h-0 flex-1 flex-col gap-2
            overflow-y-auto px-3 py-5
          "
        >
          {!collapsed && (
            <p
              className="
              mb-3 px-3 text-[10px] font-semibold
              tracking-[0.18em] text-zinc-500
            "
            >
              EXPLORE CLIMATE
            </p>
          )}

          {navigation.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              active={activePage === item.id}
              collapsed={collapsed}
              onClick={() => setActivePage(item.id)}
            />
          ))}
        </nav>

        <div
          className="hidden min-[390px]:block shrink-0
border-t border-white/[0.07]
px-5 py-4"
        >
          {!collapsed && (
            <div
              className="
              mb-4 hidden rounded-xl
              border border-[#A3FF12]/15
              bg-[#A3FF12]/[0.04] p-3 lg:block
            "
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />

                <span className="text-xs font-medium text-[#A3FF12]">
                  Climate Intelligence
                </span>
              </div>

              <p className="mt-2 text-[11px] text-zinc-500">
                Understand the changing planet through data.
              </p>
            </div>
          )}

          <NavigationItem
            item={{
              id: "settings",
              label: "Settings",
              icon: Settings,
            }}
            active={activePage === "settings"}
            collapsed={collapsed}
            onClick={() => setActivePage("settings")}
          />

          <button
            type="button"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={toggleCollapsed}
            className={`
              mt-2 flex h-12 w-full items-center gap-3
              rounded-xl px-3 text-zinc-500
              transition-colors hover:bg-white/[0.05]
              hover:text-white
              ${collapsed ? "justify-center" : ""}
            `}
          >
            {collapsed ? (
              <ChevronRight size={21} />
            ) : (
              <>
                <ChevronLeft size={21} />
                <span className="text-sm">Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ============================
          MOBILE OVERLAY
      ============================ */}

      <div
        aria-hidden="true"
        onClick={closeMobile}
        className={`
          fixed inset-0 z-40 bg-black/65
          transition-opacity duration-200
          motion-reduce:transition-none
          md:hidden
          ${
            mobileOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }
        `}
      />

      {/* ============================
          MOBILE DRAWER
      ============================ */}

      <aside
        id="mobile-climate-navigation"
        aria-label="Mobile navigation"
        inert={!mobileOpen}
        className={`
          climate-mobile-drawer
          fixed inset-y-0 left-0 z-50
          flex w-[min(320px,88vw)] flex-col
          border-r border-white/[0.08]
          bg-[#0D1512]
          shadow-2xl shadow-black/40
      transition-[transform,visibility] duration-200 
          ease-[cubic-bezier(0.22,1,0.36,1)]
          motion-reduce:transition-none
          md:hidden
       ${
         mobileOpen
           ? "visible translate-x-0"
           : "invisible -translate-x-full pointer-events-none"
       }
        `}
      >
        {/* Independent drawer header.
            No hamburger overlap. */}

        <div
          className="
          flex h-[76px] shrink-0 items-center justify-between
          border-b border-white/[0.07] px-5
        "
        >
          <Brand />

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation"
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-full bg-white/[0.06]
              text-zinc-300
              transition-colors duration-150
              active:bg-white/15 active:text-white
              focus-visible:outline-2
              focus-visible:outline-[#A3FF12]
            "
          >
            <X size={21} />
          </button>
        </div>

        {/* Current page indicator */}

        <div className="shrink-0 px-5 pb-2 pt-6">
          <p
            className="
            text-[10px] font-semibold
            tracking-[0.18em] text-zinc-500
          "
          >
            EXPLORE CLIMATE
          </p>

          <p className="mt-2 text-sm text-zinc-300">
            Currently viewing
            <span className="ml-1 text-[#A3FF12]">{currentTitle}</span>
          </p>
        </div>

        {/* Native scrolling navigation */}

        <nav
          aria-label="Mobile pages"
          className="
            climate-mobile-scroll
            min-h-0 flex-1
            space-y-1 overflow-y-auto
            px-3 py-3
          "
        >
          {navigation.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              mobile
              active={activePage === item.id}
              onClick={() => setActivePage(item.id)}
            />
          ))}

          <div className="my-4 border-t border-white/[0.06]" />

          <NavigationItem
            item={{
              id: "settings",
              label: "Settings",
              icon: Settings,
            }}
            mobile
            active={activePage === "settings"}
            onClick={() => setActivePage("settings")}
          />
        </nav>

        {/* Drawer footer */}

        <div
          className="
          shrink-0 border-t border-white/[0.07]
          px-5 py-4
        "
        >
          <div
            className="
            rounded-2xl border border-[#A3FF12]/15
            bg-[#A3FF12]/[0.04] p-4
          "
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#A3FF12]" />

              <p className="text-xs font-medium text-[#A3FF12]">
                Climate Intelligence
              </p>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-zinc-500">
              Understand the changing planet through data.
            </p>
          </div>

          <p className="mt-4 text-[10px] text-zinc-600">CLIMATELENS © 2026</p>
        </div>
      </aside>
    </>
  );
}
