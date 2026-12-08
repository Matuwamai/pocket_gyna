import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { get, getWithMeta } from "../../services/api.js";
import { JournalEntryCard } from "../../components/journal/JournalEntryCard.jsx";
import { Alert, EmptyState, ErrorState, LoadingSkeleton, useToast } from "../../components/common/Feedback.jsx";
import { DateField, SelectField } from "../../components/common/Form.jsx";
import { SecondaryButton } from "../../components/common/Buttons.jsx";
import { SYMPTOM_LABELS } from "./constants.js";
import { EditAndDelete, entriesKey, useEntryActions } from "./JournalPage.jsx";

const PAGE = 15;

export default function HistoryPage() {
  const toast = useToast();
  const actions = useEntryActions();
  const [filters, setFilters] = useState({ from: "", to: "", symptom: "" });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const qs = new URLSearchParams({ page, pageSize: PAGE, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }).toString();
  const q = useQuery({ queryKey: [...entriesKey, "history", qs], queryFn: () => getWithMeta(`/journal/entries?${qs}`) });
  const setF = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };
  const total = q.data?.meta?.total ?? 0;

  async function exportData() {
    try {
      const data = await get("/journal/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "pocket-gyna-journal.json" });
      a.click();
      URL.revokeObjectURL(url);
      toast("Journal exported");
    } catch (e) { toast(e.message, "error"); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">History</h1>
        <SecondaryButton onClick={exportData}><Download className="h-4 w-4" aria-hidden="true" />Export my journal</SecondaryButton>
      </div>
      <Alert tone="info">Only you can see these entries. You can edit or delete any of them.</Alert>
      <form className="card grid gap-4 p-4 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()} aria-label="Filter entries">
        <DateField label="From" value={filters.from} onChange={setF("from")} />
        <DateField label="To" value={filters.to} onChange={setF("to")} />
        <SelectField label="Symptom" value={filters.symptom} onChange={setF("symptom")}>
          <option value="">Any</option>
          {Object.entries(SYMPTOM_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </SelectField>
      </form>
      {q.isLoading && <LoadingSkeleton lines={4} />}
      {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
      {q.data && q.data.data.length === 0 && <EmptyState title="No entries found">Try changing the filters, or add an entry in the journal.</EmptyState>}
      <div className="grid gap-3 md:grid-cols-2">
        {q.data?.data.map((e) => <JournalEntryCard key={e.id} entry={e} onEdit={setEditing} onDelete={setDeleting} />)}
      </div>
      {total > PAGE && (
        <nav className="flex items-center justify-between" aria-label="Pagination">
          <SecondaryButton disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</SecondaryButton>
          <span className="text-sm text-muted">Page {page} of {Math.ceil(total / PAGE)}</span>
          <SecondaryButton disabled={page * PAGE >= total} onClick={() => setPage((p) => p + 1)}>Next</SecondaryButton>
        </nav>
      )}
      <EditAndDelete {...{ editing, setEditing, deleting, setDeleting, actions }} />
    </div>
  );
}
