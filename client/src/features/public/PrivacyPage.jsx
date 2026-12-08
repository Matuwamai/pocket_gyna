import { Alert } from "../../components/common/Feedback.jsx";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">Privacy notice</h1>
      <p className="text-sm text-muted">Version 2026-12-v1 · Expo demonstration</p>
      <Alert tone="warning" title="Synthetic data only in this demonstration">Please do not enter real names, phone numbers or real health information. Demo accounts and journal records are fictional.</Alert>
      {[
        ["What we collect", "Only what is needed: a display name, an email address and a password (stored as a one-way hash). The optional journal holds the entries you choose to write. We avoid collecting date of birth."],
        ["How we use it", "To sign you in and to show you your own journal. Journal entries are never used for advertising or model training."],
        ["Advertising", "We do not target ads using health data, menstrual data, age or inferred conditions. There are no ads on journal, screening, result or support pages. Any sponsor space is non-personalised, clearly labelled and can be switched off."],
        ["Your controls", "You can edit or delete any entry, export your journal, withdraw optional research consent, and delete your account and data from Settings."],
        ["Children and young people", "Accounts for people under 18 are not available in this demonstration. A production service would need a legally reviewed guardian-consent and child-data workflow first."],
        ["Legal status", "Security features do not by themselves mean legal or regulatory compliance. Kenya-specific privacy, child-data, clinical and regulatory review is required before any production use."],
      ].map(([h, t]) => (
        <section key={h} className="card p-5"><h2 className="text-lg font-bold">{h}</h2><p className="mt-2 leading-relaxed">{t}</p></section>
      ))}
    </div>
  );
}
