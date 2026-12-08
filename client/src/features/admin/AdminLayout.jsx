import { NavLink, Outlet } from "react-router-dom";

const tabs = [["/admin", "Overview", true], ["/admin/articles", "Articles"], ["/admin/ai-lab", "AI Research Lab"], ["/admin/demo", "Demo controls"]];

export default function AdminLayout() {
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-extrabold">Admin</h1><p className="text-sm text-muted">Aggregate information only. Private journal text is never shown here.</p></div>
      <nav aria-label="Admin sections" className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `t whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold no-underline ${isActive ? "border-brand-700 bg-brand-700 text-white" : "border-[#cdbbe0] bg-white text-brand-700"}`}>{label}</NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
