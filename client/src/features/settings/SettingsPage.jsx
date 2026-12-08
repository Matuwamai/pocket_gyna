import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { get, put, patch, del } from "../../services/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { Alert, LoadingSkeleton, Modal, useToast } from "../../components/common/Feedback.jsx";
import { Checkbox, PasswordField, TextField } from "../../components/common/Form.jsx";
import { DangerButton, PrimaryButton, SecondaryButton } from "../../components/common/Buttons.jsx";

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(user.displayName);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [delError, setDelError] = useState("");
  const consent = useQuery({ queryKey: ["consent"], queryFn: () => get("/consent") });
  const saveName = useMutation({ mutationFn: () => patch("/users/me", { displayName: name.trim() }), onSuccess: (d) => { setUser(d.user); toast("Profile updated"); }, onError: (e) => toast(e.message, "error") });
  const research = useMutation({ mutationFn: (accepted) => put("/consent/research", { accepted }), onSuccess: (d) => { qc.setQueryData(["consent"], d); toast("Consent preference saved"); }, onError: (e) => toast(e.message, "error") });
  const remove = useMutation({
    mutationFn: () => del("/users/me", { password }),
    onSuccess: async () => { await logout().catch(() => {}); navigate("/"); },
    onError: (e) => setDelError(e.message),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold">Settings</h1>
      <section className="card space-y-4 p-5" aria-labelledby="profile">
        <h2 id="profile" className="text-lg font-bold">Profile</h2>
        <TextField label="Display name" required value={name} onChange={(e) => setName(e.target.value)} />
        <p className="text-sm text-muted">Email: {user.email}</p>
        <PrimaryButton loading={saveName.isPending} disabled={name.trim().length < 2 || name.trim() === user.displayName} onClick={() => saveName.mutate()}>Save profile</PrimaryButton>
      </section>
      <section className="card space-y-3 p-5" aria-labelledby="consent">
        <h2 id="consent" className="text-lg font-bold">Consent and privacy</h2>
        {consent.isLoading ? <LoadingSkeleton lines={2} /> : (
          <>
            <p className="text-sm">Privacy notice: <strong>{consent.data?.privacy.active ? `acknowledged (version ${consent.data.version})` : "not recorded"}</strong></p>
            <Checkbox checked={Boolean(consent.data?.research.active)} onChange={(e) => research.mutate(e.target.checked)} disabled={research.isPending}>
              Optional research consent. Separate from the privacy notice, can be withdrawn at any time, and journal entries are never silently used for model training.
            </Checkbox>
          </>
        )}
      </section>
      <section className="card space-y-3 border-red-800 p-5" aria-labelledby="danger">
        <h2 id="danger" className="text-lg font-bold text-red-900">Delete account and data</h2>
        <p className="text-sm">This permanently deletes your account, journal entries, consent records and subscriptions. It cannot be undone.</p>
        {user.role === "ADMIN" ? <Alert tone="info">Administrator accounts cannot be deleted here.</Alert> : <DangerButton onClick={() => setOpen(true)}>Delete my account</DangerButton>}
      </section>
      <Modal open={open} title="Delete your account?" onClose={() => { setOpen(false); setPassword(""); setDelError(""); }}>
        <div className="space-y-4">
          <p className="text-sm">Enter your password to confirm.</p>
          <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} error={delError} autoComplete="current-password" />
          <div className="flex gap-3"><DangerButton loading={remove.isPending} disabled={!password} onClick={() => { setDelError(""); remove.mutate(); }}>Delete everything</DangerButton><SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton></div>
        </div>
      </Modal>
    </div>
  );
}
