import { useQuery } from "@tanstack/react-query";
import { get } from "../../services/api.js";
import { AdminStatCard } from "../../components/common/Cards.jsx";
import { ErrorState, LoadingSkeleton } from "../../components/common/Feedback.jsx";

export default function AdminOverview() {
  const o = useQuery({ queryKey: ["admin", "overview"], queryFn: () => get("/admin/overview") });
  const logs = useQuery({ queryKey: ["admin", "audit"], queryFn: () => get("/admin/audit-logs") });
  if (o.isLoading) return <LoadingSkeleton lines={4} />;
  if (o.isError) return <ErrorState error={o.error} onRetry={o.refetch} />;
  const d = o.data;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStatCard label="Demo users" value={d.demoUsers} />
        <AdminStatCard label="Journal entries" value={d.journalEntries} hint="Demo accounts only" />
        <AdminStatCard label="Published articles" value={d.publishedArticles} />
        <AdminStatCard label="Draft articles" value={d.draftArticles} />
        <AdminStatCard label="Demo subscriptions" value={d.demoSubscriptions} />
      </div>
      <section className="card p-5" aria-labelledby="audit">
        <h2 id="audit" className="text-lg font-bold">Audit log</h2>
        <p className="text-sm text-muted">Admin actions only. No journal content is ever recorded.</p>
        {logs.isLoading ? <LoadingSkeleton /> : logs.data?.length ? (
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead><tr className="border-b text-left"><th scope="col" className="py-2">When</th><th scope="col">Action</th><th scope="col">Entity</th><th scope="col">Actor</th></tr></thead>
            <tbody>{logs.data.slice(0, 15).map((l) => <tr key={l.id} className="border-b last:border-0"><td className="py-2 pr-2 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td><td>{l.action}</td><td>{l.entityType}</td><td>{l.actor || "system"}</td></tr>)}</tbody></table></div>
        ) : <p className="mt-3 text-sm text-muted">No actions recorded yet.</p>}
      </section>
    </div>
  );
}
