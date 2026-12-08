import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { TextField, PasswordField } from "../../components/common/Form.jsx";
import { PrimaryButton } from "../../components/common/Buttons.jsx";
import { Alert } from "../../components/common/Feedback.jsx";
import { usePublicSettings } from "../../services/hooks.js";

export default function LoginPage() {
  const { user, login } = useAuth();
  const { data: settings } = usePublicSettings();
  const navigate = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === "ADMIN" ? "/admin" : "/app/dashboard"} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      const from = loc.state?.from;
      navigate(u.role === "ADMIN" ? "/admin" : from && from.startsWith("/app") ? from : "/app/dashboard", { replace: true });
    } catch (err) {
      setError(err.status === 401 ? "Email or password is incorrect." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Log in</h1>
        <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
          {error && <Alert tone="error">{error}</Alert>}
          <TextField label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordField label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <PrimaryButton type="submit" loading={busy} className="w-full">Log in</PrimaryButton>
        </form>
        {settings?.demoMode && (
          <p className="mt-4 rounded-lg bg-lavender p-3 text-xs text-muted">
            <strong>Demo mode.</strong> Synthetic account: demo.one@example.test. The demo password is in the project README.
          </p>
        )}
        <p className="mt-4 text-sm text-muted">New here? <Link to="/auth/register">Registration information</Link></p>
      </div>
    </div>
  );
}
