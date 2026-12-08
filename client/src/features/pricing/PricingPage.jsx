import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { get, post } from "../../services/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { Alert, ErrorState, LoadingSkeleton } from "../../components/common/Feedback.jsx";
import { PrimaryButton, SecondaryButton } from "../../components/common/Buttons.jsx";
import { DemoLabel } from "../../components/common/Safety.jsx";

const money = (minor, cur) => (minor === 0 ? "Free" : new Intl.NumberFormat("en", { style: "currency", currency: cur }).format(minor / 100));

export default function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [notice, setNotice] = useState(null);
  const plans = useQuery({ queryKey: ["plans"], queryFn: () => get("/plans") });
  const sub = useQuery({ queryKey: ["subscription"], queryFn: () => get("/subscriptions/me"), enabled: Boolean(user) });
  const checkout = useMutation({
    mutationFn: () => post("/subscriptions/mock-checkout"),
    onSuccess: (d) => { setNotice({ tone: "success", text: d.notice }); qc.invalidateQueries({ queryKey: ["subscription"] }); },
    onError: (e) => setNotice({ tone: "error", text: e.message }),
  });
  const cancel = useMutation({ mutationFn: () => post("/subscriptions/cancel"), onSuccess: () => { setNotice({ tone: "info", text: "Demo subscription cancelled." }); qc.invalidateQueries({ queryKey: ["subscription"] }); } });

  if (plans.isLoading) return <LoadingSkeleton lines={5} />;
  if (plans.isError) return <ErrorState error={plans.error} onRetry={plans.refetch} />;
  const mock = plans.data.isDemoCheckout;
  const active = sub.data?.subscription;

  return (
    <div className="space-y-6">
      <div><div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">Pricing</h1>{mock && <DemoLabel>Demo checkout, no real payment</DemoLabel>}</div>
        <p className="mt-1 max-w-2xl text-muted">Essential health and urgent-care information is always free and is never placed behind a paywall.</p></div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        {plans.data.plans.map((p) => {
          const est = p.features?.localEstimate;
          const premium = p.code === "PREMIUM";
          return (
            <section key={p.id} className={`card p-6 ${premium ? "border-brand-500" : ""}`} aria-labelledby={`plan-${p.code}`}>
              <h2 id={`plan-${p.code}`} className="text-xl font-bold">{p.name}</h2>
              <p className="mt-2 text-4xl font-extrabold text-heading">{money(p.priceMinor, p.currency)}{p.priceMinor > 0 && <span className="text-base font-medium text-muted"> / month</span>}</p>
              {est && <p className="text-xs text-muted">≈ {est.currency} {est.amountMinor / 100} per month. {est.note}.</p>}
              <ul className="mt-4 space-y-2">{(p.features?.items || []).map((f) => <li key={f} className="flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />{f}</li>)}</ul>
              <div className="mt-6">
                {!premium ? <SecondaryButton to="/education">Start learning</SecondaryButton>
                  : active ? <div className="space-y-2"><p className="text-sm font-semibold text-brand-700">Demo subscription active</p><SecondaryButton onClick={() => cancel.mutate()} loading={cancel.isPending}>Cancel demo subscription</SecondaryButton></div>
                  : mock ? <PrimaryButton loading={checkout.isPending} onClick={() => (user ? checkout.mutate() : navigate("/auth/login", { state: { from: "/pricing" } }))}>{user ? "Try demo checkout" : "Log in to try demo checkout"}</PrimaryButton>
                  : <Alert tone="info">Live payments are not enabled.</Alert>}
              </div>
            </section>
          );
        })}
      </div>
      <p className="text-xs text-muted">Premium at about US$1 per month is a pricing concept. Nothing is charged in this demonstration.</p>
    </div>
  );
}
