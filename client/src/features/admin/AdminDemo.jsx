import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, patch, post } from "../../services/api.js";
import { Alert, ErrorState, LoadingSkeleton, Modal, useToast } from "../../components/common/Feedback.jsx";
import { Checkbox, TextField } from "../../components/common/Form.jsx";
import { DangerButton, SecondaryButton } from "../../components/common/Buttons.jsx";
import { StatCard } from "../../components/common/Cards.jsx";

const PHRASE = "RESET DEMO DATA";

export default function AdminDemo() {
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const s = useQuery({ queryKey: ["admin", "demo"], queryFn: () => get("/admin/demo/status") });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["settings"] }); };
  const sponsor = useMutation({ mutationFn: (enabled) => patch("/admin/demo/sponsor", { enabled }), onSuccess: () => { refresh(); toast("Sponsor setting saved"); }, onError: (e) => toast(e.message, "error") });
  const reset = useMutation({ mutationFn: () => post("/admin/demo/reset", { confirm }), onSuccess: (d) => { refresh(); setOpen(false); setConfirm(""); toast(`Demo data reset (${d.recreatedUsers} synthetic users recreated)`); }, onError: (e) => setErr(e.message) });

  if (s.isLoading) return <LoadingSkeleton />;
  if (s.isError) return <ErrorState error={s.error} onRetry={s.refetch} />;
  const d = s.data;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Demo mode" value={d.demoMode ? "On" : "Off"} /><StatCard label="Payment mode" value={d.paymentMode} hint="Mock never charges money" />
        <StatCard label="Public registration" value={d.registrationEnabled ? "On" : "Off"} /><StatCard label="Synthetic users" value={d.demoUsers} />
      </div>
      <section className="card space-y-3 p-5" aria-labelledby="sp"><h2 id="sp" className="text-lg font-bold">Sponsor placeholder</h2>
        <p className="text-sm text-muted">Non-personalised and clearly labelled. Appears only on the landing page and education index, never on journal, screening, result or support pages.</p>
        <Checkbox checked={d.sponsorPlaceholderEnabled} disabled={sponsor.isPending} onChange={(e) => sponsor.mutate(e.target.checked)}>Show sponsor placeholder</Checkbox></section>
      <section className="card space-y-3 border-red-800 p-5" aria-labelledby="rs"><h2 id="rs" className="text-lg font-bold text-red-900">Reset synthetic demo data</h2>
        <p className="text-sm">Removes ONLY synthetic demo users and their records, then recreates the standard demo accounts. Real accounts and articles are untouched.</p>
        {d.demoMode ? <DangerButton onClick={() => setOpen(true)}>Reset demo data…</DangerButton> : <Alert tone="info">Reset is only available when DEMO_MODE=true.</Alert>}</section>
      <Modal open={open} title="Reset demo data?" onClose={() => { setOpen(false); setErr(""); }}>
        <div className="space-y-4"><p className="text-sm">Type <strong>{PHRASE}</strong> to confirm.</p>
          <TextField label="Confirmation" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={err} required />
          <div className="flex gap-3"><DangerButton disabled={confirm !== PHRASE} loading={reset.isPending} onClick={() => { setErr(""); reset.mutate(); }}>Reset</DangerButton><SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton></div></div>
      </Modal>
    </div>
  );
}
