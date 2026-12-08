import { Link } from "react-router-dom";
import { FlaskConical, HeartPulse, ShieldCheck } from "lucide-react";
import { Checkbox } from "./Form.jsx";

export const DISCLAIMER =
  "Pocket Gyna AI is an educational and research prototype. It is not a medical device and does not diagnose, detect, confirm, rule out or predict any condition. It is not a substitute for a qualified health professional.";

export function SafetyNotice({ className = "" }) {
  return (
    <aside aria-label="Safety statement" className={`flex gap-3 rounded-xl border border-blush bg-white p-4 text-sm ${className}`}>
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
      <p><strong className="text-heading">Educational use only.</strong> {DISCLAIMER}</p>
    </aside>
  );
}

export function ExperimentalLabel({ children = "Experimental research only" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500 bg-lavender px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />{children}
    </span>
  );
}

export function DemoLabel({ children = "Demo / synthetic data" }) {
  return <span className="inline-flex rounded-full bg-blush px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-800">{children}</span>;
}

// Calm, non-alarming information about when to get help promptly. It informs; it does not triage.
export function UrgentCarePanel() {
  return (
    <section aria-labelledby="urgent-care" className="card border-brand-500 p-5">
      <h2 id="urgent-care" className="flex items-center gap-2 text-base font-bold"><HeartPulse className="h-5 w-5 text-brand-700" aria-hidden="true" />When to get help quickly</h2>
      <p className="mt-2 text-sm leading-relaxed">
        If you have very severe or rapidly worsening pain, you faint, or you have a fever together with pelvic pain, contact your local emergency services or go to a qualified health facility. This panel is information only; it cannot assess your situation.
      </p>
    </section>
  );
}

// Non-personalised, clearly labelled, and switchable off by an admin. Never shown on journal/screening/result/support pages.
export function SponsorPlaceholder({ enabled }) {
  if (!enabled) return null;
  return (
    <aside aria-label="Sponsor placeholder" className="rounded-xl border border-dashed border-[#cdbbe0] bg-white/70 p-4 text-center text-xs text-muted">
      <span className="font-semibold uppercase tracking-wide">Sponsor placeholder</span>
      <p className="mt-1">Non-personalised space. Not based on any health or personal information.</p>
    </aside>
  );
}

export function ConsentPanel({ checked, onChange, error, researchChecked, onResearchChange }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-[#e6dcf2] bg-lavender p-4">
      <legend className="px-1 text-sm font-bold text-heading">Consent</legend>
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} error={error}>
        I have read the <Link to="/privacy" className="font-semibold underline">privacy notice</Link> and agree to it. <span className="text-red-700" aria-hidden="true">*</span>
      </Checkbox>
      {onResearchChange && (
        <Checkbox checked={researchChecked} onChange={(e) => onResearchChange(e.target.checked)}>
          Optional: allow my de-identified data to be used for research. This is separate, can be withdrawn any time, and never happens silently.
        </Checkbox>
      )}
    </fieldset>
  );
}
