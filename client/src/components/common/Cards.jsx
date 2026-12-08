import { Link } from "react-router-dom";

export function FeatureCard({ icon: Icon, title, children }) {
  return (
    <div className="card t p-5 hover:shadow-md">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-brand-700"><Icon className="h-6 w-6" aria-hidden="true" /></span>
      <h3 className="mt-3 text-base font-bold">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}

export function CategoryPill({ active, children, ...rest }) {
  return (
    <button type="button" aria-pressed={active} {...rest}
      className={`t min-h-11 rounded-full border px-4 text-sm font-semibold ${active ? "border-brand-700 bg-brand-700 text-white" : "border-[#cdbbe0] bg-white text-brand-700 hover:bg-lavender"}`}>
      {children}
    </button>
  );
}

export function StatCard({ label, value, hint }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold text-heading">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
export const AdminStatCard = StatCard;

export function ArticleCard({ article }) {
  return (
    <article className="card t flex h-full flex-col p-5 hover:shadow-md">
      {article.category && <p className="text-xs font-bold uppercase tracking-wide text-brand-500">{article.category.name}</p>}
      <h3 className="mt-1 text-lg font-bold"><Link to={`/education/${article.slug}`} className="text-heading no-underline hover:underline">{article.title}</Link></h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{article.summary}</p>
      {article.reviewStatus !== "REVIEWED" && <p className="mt-3 text-xs font-semibold text-amber-900">Awaiting professional review</p>}
      <Link to={`/education/${article.slug}`} className="mt-3 text-sm font-semibold">Read article →</Link>
    </article>
  );
}
