import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, CalendarDays, History, LayoutDashboard, Menu, Settings, X } from "lucide-react";
import { BrandLogo } from "../common/BrandLogo.jsx";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { DemoLabel, DISCLAIMER } from "../common/Safety.jsx";
import { usePublicSettings } from "../../services/hooks.js";
import { SecondaryButton } from "../common/Buttons.jsx";

const publicLinks = [
  { to: "/education", label: "Learn" },
  { to: "/screening-info", label: "Screening info" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
];
const appTabs = [
  { to: "/app/dashboard", label: "Home", Icon: LayoutDashboard },
  { to: "/app/journal", label: "Journal", Icon: CalendarDays },
  { to: "/app/history", label: "History", Icon: History },
  { to: "/education", label: "Learn", Icon: BookOpen },
  { to: "/app/settings", label: "Settings", Icon: Settings },
];

const linkCls = ({ isActive }) =>
  `t rounded-lg px-3 py-2 text-sm font-semibold no-underline ${isActive ? "bg-lavender text-brand-700" : "text-ink hover:bg-lavender"}`;

export function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const { data: settings } = usePublicSettings();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const inApp = loc.pathname.startsWith("/app") && Boolean(user);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  async function onLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">Skip to main content</a>
      {settings?.demoMode && (
        <div className="bg-brand-700 px-4 py-1.5 text-center text-xs text-white">
          <strong>Expo demonstration.</strong> Synthetic data only. Do not enter real health information.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-[#e6dcf2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2.5">
          <Link to={user ? "/app/dashboard" : "/"} className="no-underline" aria-label="Pocket Gyna AI home"><BrandLogo /></Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {publicLinks.map((l) => <NavLink key={l.to} to={l.to} className={linkCls}>{l.label}</NavLink>)}
            {isAdmin && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                {!isAdmin && <NavLink to="/app/dashboard" className={linkCls}>My space</NavLink>}
                <SecondaryButton onClick={onLogout}>Log out</SecondaryButton>
              </>
            ) : (
              <SecondaryButton to="/auth/login">Log in</SecondaryButton>
            )}
          </div>
          <button className="rounded-lg p-2 text-brand-700 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
            {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="flex flex-col gap-1 border-t border-[#e6dcf2] bg-white px-4 py-3 md:hidden">
            {publicLinks.map((l) => <NavLink key={l.to} to={l.to} className={linkCls}>{l.label}</NavLink>)}
            {isAdmin && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
            {user ? <button onClick={onLogout} className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-brand-700 hover:bg-lavender">Log out</button>
              : <NavLink to="/auth/login" className={linkCls}>Log in</NavLink>}
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className={`mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:py-10 ${inApp ? "pb-28 md:pb-10" : ""}`}>
        <Outlet />
      </main>

      <footer className="border-t border-[#e6dcf2] bg-white px-4 py-8 text-sm text-muted">
        <div className="mx-auto max-w-[1200px] space-y-3">
          <div className="flex flex-wrap items-center gap-3"><BrandLogo /><span className="font-semibold text-brand-700">Know. Care. Thrive.</span>{settings?.demoMode && <DemoLabel />}</div>
          <p className="max-w-3xl">{DISCLAIMER}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link to="/privacy">Privacy</Link><Link to="/screening-info">Screening info</Link><Link to="/about">About</Link><Link to="/pricing">Pricing</Link>
          </p>
        </div>
      </footer>

      {inApp && (
        <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e6dcf2] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {appTabs.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline ${isActive ? "text-brand-700" : "text-muted"}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
