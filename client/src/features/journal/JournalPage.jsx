import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, post, patch, del } from "../../services/api.js";
import { JournalForm } from "./JournalForm.jsx";
import { JournalEntryCard } from "../../components/journal/JournalEntryCard.jsx";
import { Alert, EmptyState, ErrorState, LoadingSkeleton, Modal, useToast } from "../../components/common/Feedback.jsx";
import { DangerButton, SecondaryButton } from "../../components/common/Buttons.jsx";
import { DemoLabel } from "../../components/common/Safety.jsx";
import { fmtDate } from "./constants.js";

export const entriesKey = ["journal"];

export function useEntryActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: entriesKey });
  return {
    create: useMutation({ mutationFn: (b) => post("/journal/entries", b), onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...b }) => patch(`/journal/entries/${id}`, b), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (id) => del(`/journal/entries/${id}`), onSuccess: refresh }),
  };
}

export function EditAndDelete({ editing, setEditing, deleting, setDeleting, actions }) {
  const toast = useToast();
  return (
    <>
      <Modal open={Boolean(editing)} title="Edit entry" onClose={() => setEditing(null)}>
        {editing && <JournalForm initial={editing} submitLabel="Save changes" onCancel={() => setEditing(null)}
          onSubmit={async (b) => { await actions.update.mutateAsync({ id: editing.id, ...b }); setEditing(null); toast("Entry updated"); }} />}
      </Modal>
      <Modal open={Boolean(deleting)} title="Delete this entry?" onClose={() => setDeleting(null)}>
        <p className="text-sm">The entry from {deleting && fmtDate(deleting.entryDate)} will be permanently deleted.</p>
        <div className="mt-4 flex gap-3">
          <DangerButton loading={actions.remove.isPending} onClick={async () => { await actions.remove.mutateAsync(deleting.id); setDeleting(null); toast("Entry deleted"); }}>Delete</DangerButton>
          <SecondaryButton onClick={() => setDeleting(null)}>Keep it</SecondaryButton>
        </div>
      </Modal>
    </>
  );
}

export default function JournalPage() {
  const toast = useToast();
  const actions = useEntryActions();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const q = useQuery({ queryKey: [...entriesKey, "recent"], queryFn: () => get("/journal/entries?pageSize=5") });

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="space-y-4 lg:col-span-3">
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">Journal</h1><DemoLabel /></div>
        <Alert tone="info" title="A journal is not a diagnosis">Recording how you feel helps you notice patterns. It cannot tell you whether you have a medical condition. Every field except the date is optional.</Alert>
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-bold">New entry</h2>
          <JournalForm onSubmit={async (b) => { await actions.create.mutateAsync(b); toast("Entry saved"); }} />
        </div>
      </section>
      <section className="space-y-3 lg:col-span-2" aria-labelledby="recent">
        <h2 id="recent" className="text-lg font-bold">Recent entries</h2>
        {q.isLoading && <LoadingSkeleton />}
        {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
        {q.data && q.data.length === 0 && <EmptyState title="No entries yet">Your first entry will appear here.</EmptyState>}
        {q.data?.map((e) => <JournalEntryCard key={e.id} entry={e} onEdit={setEditing} onDelete={setDeleting} />)}
      </section>
      <EditAndDelete {...{ editing, setEditing, deleting, setDeleting, actions }} />
    </div>
  );
}
