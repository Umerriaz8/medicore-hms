import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Activity, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Search, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { NAV_MODULES, isRouteImplemented } from "../config/navigation";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [showNotifs, setShowNotifs] = useState(false);

  const role = String(user?.role || user?.role_name || "ADMIN").toUpperCase();

  const allowedModules = useMemo(() => {
    return NAV_MODULES.filter((item) => {
      if (!item.roles || item.roles.length === 0) return true;
      return item.roles.includes(role);
    });
  }, [role]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const todayLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }),
    []
  );

  const handleLogout = () => {
    if (typeof logout === "function") logout();
    navigate("/login", { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#08101c] border-r border-slate-800/90 text-slate-300">
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">MediCore HMS</div>
              <div className="text-[11px] text-slate-400 truncate">Clinical ERP</div>
            </div>
          )}
        </div>
        <button type="button" onClick={() => setCollapsed((c) => !c)} className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer" title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button type="button" onClick={() => setMobileOpen(false)} className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {allowedModules.map((item) => {
          const Icon = item.icon;
          const implemented = isRouteImplemented(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? "bg-teal-500/15 text-teal-200 border border-teal-500/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && !implemented && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">Planned</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80">
        <button type="button" onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 cursor-pointer">
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060c15] text-slate-100 flex">
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-20" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{renderSidebarContent()}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#091220]/90 backdrop-blur border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer">
              <Menu className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline-block text-xs text-slate-400 whitespace-nowrap">{todayLabel}</span>
            <div className="relative w-48 sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search appointments, doctors, dept..."
                className="w-full bg-[#070d18]/90 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500/60"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button type="button" onClick={() => setShowNotifs((s) => !s)} className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Notifications">
                <Bell className="w-4 h-4" />
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-72 z-50 rounded-2xl bg-[#0c1624] border border-slate-700 p-3.5 text-xs shadow-2xl space-y-2">
                  <div className="font-semibold text-white">System Notifications</div>
                  <div className="text-slate-400">Alerts are sourced from live APIs; pharmacy and lab endpoints are marked pending until added.</div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-xs font-semibold text-teal-200">
                {(user?.full_name || user?.name || user?.email || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-medium text-white truncate max-w-[140px]">{user?.full_name || user?.name || user?.email || "Staff User"}</div>
                <div className="text-[10px] text-teal-300">{role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet context={{ globalSearch }} />
        </main>
      </div>
    </div>
  );
}
