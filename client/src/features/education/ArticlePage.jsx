import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { get } from "../../services/api.js";
import { Alert, EmptyState, ErrorState, LoadingSkeleton } from "../../components/common/Feedback.jsx";
import { ArticleCard } from "../../components/common/Cards.jsx";
import { PrimaryButton } from "../../components/common/Buttons.jsx";
import { SafetyNotice, UrgentCarePanel } from "../../components/common/Safety.jsx";

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : null);

export default function ArticlePage() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ["education", "article", slug], queryFn: () => get(`/education/articles/${slug}`) });
  if (q.isLoading) return <LoadingSkeleton lines={6} />;
  if (q.error?.status === 404) return <EmptyState title="Article not found" action={<PrimaryButton to="/education">Back to library</PrimaryButton>}>It may not be published.</EmptyState>;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const { article, related } = q.data;
  const refs = article.sourceReferences || [];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm"><Link to="/education">← Education library</Link></nav>
      <header>
        {article.category && <p className="text-xs font-bold uppercase tracking-wide text-brand-500">{article.category.name}</p>}
        <h1 className="mt-1 text-3xl font-extrabold md:text-4xl">{article.title}</h1>
        <p className="mt-2 text-muted">{article.summary}</p>
        <p className="mt-2 text-xs text-muted">
          {article.reviewStatus === "REVIEWED" && article.reviewedBy ? <>Reviewed by {article.reviewedBy}{article.reviewedAt ? ` on ${fmt(article.reviewedAt)}` : ""}</> : "Review status: not yet reviewed"}
        </p>
      </header>
      {article.reviewStatus !== "REVIEWED" && <Alert tone="warning" title="Not yet reviewed">This content has not been checked by a qualified professional. Treat it as a draft for education only.</Alert>}
      <article className="card prose-article p-6"><ReactMarkdown>{article.bodyMarkdown}</ReactMarkdown></article>
      <section className="card p-5" aria-labelledby="sources">
        <h2 id="sources" className="text-lg font-bold">Sources</h2>
        {refs.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{refs.map((r, i) => <li key={i}>{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : r.title}</li>)}</ul>
          : <p className="mt-2 text-sm text-muted">No sources have been added yet. An editor must add reputable references before this article is marked as reviewed.</p>}
      </section>
      <UrgentCarePanel />
      <SafetyNotice />
      {related.length > 0 && <section aria-labelledby="related"><h2 id="related" className="mb-3 text-xl font-bold">Related articles</h2><div className="grid gap-4 sm:grid-cols-2">{related.map((a) => <ArticleCard key={a.id} article={a} />)}</div></section>}
    </div>
  );
}
