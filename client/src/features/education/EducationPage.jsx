import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { get, getWithMeta } from "../../services/api.js";
import { ArticleCard, CategoryPill } from "../../components/common/Cards.jsx";
import { EmptyState, ErrorState, LoadingSkeleton } from "../../components/common/Feedback.jsx";
import { SafetyNotice, SponsorPlaceholder, UrgentCarePanel } from "../../components/common/Safety.jsx";
import { SecondaryButton } from "../../components/common/Buttons.jsx";
import { usePublicSettings } from "../../services/hooks.js";

export default function EducationPage() {
  const { data: settings } = usePublicSettings();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setQ(input.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [input]);
  const cats = useQuery({ queryKey: ["education", "cats"], queryFn: () => get("/education/categories") });
  const params = new URLSearchParams({ page, pageSize: 9, ...(q && { q }), ...(category && { category }) }).toString();
  const list = useQuery({ queryKey: ["education", "list", params], queryFn: () => getWithMeta(`/education/articles?${params}`) });
  const total = list.data?.meta?.total ?? 0;

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-extrabold">Education library</h1><p className="mt-1 max-w-2xl text-muted">Plain-language articles about periods, pain and reproductive health. Free for everyone.</p></div>
      <div role="search" className="relative max-w-xl">
        <label htmlFor="search" className="sr-only">Search articles</label>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input id="search" type="search" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search articles"
          className="min-h-11 w-full rounded-xl border border-[#cdbbe0] bg-white py-2 pl-10 pr-3" />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Categories">
        <CategoryPill active={!category} onClick={() => { setCategory(""); setPage(1); }}>All</CategoryPill>
        {cats.data?.map((c) => <CategoryPill key={c.id} active={category === c.slug} onClick={() => { setCategory(c.slug); setPage(1); }}>{c.name}</CategoryPill>)}
      </div>
      {list.isLoading && <LoadingSkeleton lines={4} />}
      {list.isError && <ErrorState error={list.error} onRetry={list.refetch} />}
      {list.data && list.data.data.length === 0 && <EmptyState title="No articles found">Try a different search. Articles appear here once a qualified reviewer has approved them.</EmptyState>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.data?.data.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
      {total > 9 && (
        <nav className="flex items-center justify-between" aria-label="Pagination">
          <SecondaryButton disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</SecondaryButton>
          <span className="text-sm text-muted">Page {page} of {Math.ceil(total / 9)}</span>
          <SecondaryButton disabled={page * 9 >= total} onClick={() => setPage((p) => p + 1)}>Next</SecondaryButton>
        </nav>
      )}
      <div className="grid gap-4 md:grid-cols-2"><UrgentCarePanel /><SafetyNotice /></div>
      <SponsorPlaceholder enabled={settings?.sponsorPlaceholderEnabled} />
    </div>
  );
}
