import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarDays, History } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { get } from "../../services/api.js";
import { JournalEntryCard } from "../../components/journal/JournalEntryCard.jsx";
import { ArticleCard, FeatureCard } from "../../components/common/Cards.jsx";
import { EmptyState, LoadingSkeleton } from "../../components/common/Feedback.jsx";
import { DemoLabel, SafetyNotice, UrgentCarePanel } from "../../components/common/Safety.jsx";

export default function DashboardPage() {
  const { user } = useAuth();
  const entries = useQuery({ queryKey: ["journal", "dash"], queryFn: () => get("/journal/entries?pageSize=3") });
  const articles = useQuery({ queryKey: ["education", "dash"], queryFn: () => get("/education/articles?pageSize=3") });
  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">Welcome, {user.displayName}</h1>{user.isDemo && <DemoLabel />}</div>
        <p className="mt-1 text-muted">Everything here is private to you.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/app/journal" className="no-underline"><FeatureCard icon={CalendarDays} title="Add a journal entry">Record how you feel today.</FeatureCard></Link>
        <Link to="/app/history" className="no-underline"><FeatureCard icon={History} title="View history">Filter, edit, export or delete.</FeatureCard></Link>
        <Link to="/education" className="no-underline"><FeatureCard icon={BookOpen} title="Education library">Plain-language articles.</FeatureCard></Link>
      </div>
      <section aria-labelledby="recent"><h2 id="recent" className="mb-3 text-xl font-bold">Recent journal entries</h2>
        {entries.isLoading ? <LoadingSkeleton /> : entries.data?.length ? <div className="grid gap-3 md:grid-cols-3">{entries.data.map((e) => <JournalEntryCard key={e.id} entry={e} />)}</div>
          : <EmptyState title="No entries yet">Add your first entry in the journal.</EmptyState>}
      </section>
      <section aria-labelledby="learn"><h2 id="learn" className="mb-3 text-xl font-bold">From the education library</h2>
        {articles.isLoading ? <LoadingSkeleton /> : articles.data?.length ? <div className="grid gap-4 md:grid-cols-3">{articles.data.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
          : <EmptyState title="No published articles yet">Articles appear once a reviewer has approved them.</EmptyState>}
      </section>
      <div className="grid gap-4 md:grid-cols-2"><UrgentCarePanel /><SafetyNotice /></div>
    </div>
  );
}
