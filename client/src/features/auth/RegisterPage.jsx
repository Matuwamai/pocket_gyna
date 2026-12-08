import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { authService } from "../../services/authService.js";
import { fieldErrors } from "../../services/api.js";
import { Checkbox, PasswordField, TextField } from "../../components/common/Form.jsx";
import { PrimaryButton } from "../../components/common/Buttons.jsx";
import { Alert } from "../../components/common/Feedback.jsx";
import { ConsentPanel } from "../../components/common/Safety.jsx";
import { usePublicSettings } from "../../services/hooks.js";

export default function RegisterPage() {
  const { data: settings } = usePublicSettings();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: "", email: "", password: "", confirmAdult: false, privacyConsent: false, researchConsent: false });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const enabled = settings?.registrationEnabled === true;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setMessage(null);
    const next = {};
    if (form.displayName.trim().length < 2) next.displayName = "Enter a display name (2+ characters).";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (form.password.length < 10) next.password = "Use at least 10 characters.";
    if (!form.privacyConsent) next.privacyConsent = "Please acknowledge the privacy notice to continue.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const user = await authService.register({ ...form, displayName: form.displayName.trim(), email: form.email.trim() });
      setUser(user);
      navigate("/app/dashboard");
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage({ tone: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Create an account</h1>
        {!enabled && (
          <Alert tone="warning" title="Registration is turned off in this demonstration" className="mt-4">
            To protect privacy, no visitor accounts are created and no personal health information is collected. Please use the synthetic demo account. Accounts for people under 18 need a guardian-consent workflow that has not been built yet.
          </Alert>
        )}
        <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
          <fieldset disabled={!enabled} className="space-y-4 disabled:opacity-60">
            {message && <Alert tone={message.tone}>{message.text}</Alert>}
            <TextField label="Display name" required autoComplete="nickname" value={form.displayName} onChange={set("displayName")} error={errors.displayName} hint="You do not need to use your real name." />
            <TextField label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
            <PasswordField label="Password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 10 characters." />
            <Checkbox checked={form.confirmAdult} onChange={set("confirmAdult")}>I confirm I am 18 or older. (Under-18 accounts are not available yet.)</Checkbox>
            <ConsentPanel checked={form.privacyConsent} onChange={(v) => setForm((f) => ({ ...f, privacyConsent: v }))} error={errors.privacyConsent}
              researchChecked={form.researchConsent} onResearchChange={(v) => setForm((f) => ({ ...f, researchConsent: v }))} />
            <PrimaryButton type="submit" loading={busy} className="w-full">Create account</PrimaryButton>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
