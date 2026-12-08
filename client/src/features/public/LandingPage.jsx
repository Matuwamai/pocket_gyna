import { BookOpen, CalendarHeart, FlaskConical, ShieldCheck } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "../../components/common/Buttons.jsx";
import { FeatureCard } from "../../components/common/Cards.jsx";
import { SafetyNotice, SponsorPlaceholder } from "../../components/common/Safety.jsx";
import { LotusMark } from "../../components/common/BrandLogo.jsx";
import { usePublicSettings } from "../../services/hooks.js";

const steps = [
  ["1", "Learn", "Read plain-language education articles about periods, pain and reproductive health."],
  ["2", "Track (optional)", "Keep a private demo journal of your cycle and how you feel."],
  ["3", "Talk to someone", "Use what you learn to start a conversation with a trusted adult or health professional."],
];

export default function LandingPage() {
  const { data: settings } = usePublicSettings();
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-500">Know. Care. Thrive.</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight md:text-5xl">Reproductive health information you can understand and trust</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
            Pocket Gyna AI helps people recognise when persistent menstrual or pelvic symptoms deserve professional attention, with calm education, an optional private journal, and a transparent research demonstration.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <PrimaryButton to="/education">Explore education</PrimaryButton>
            <SecondaryButton to="/auth/login">Log in to the demo</SecondaryButton>
          </div>
        </div>
        <div className="card flex items-center justify-center bg-gradient-to-br from-white to-lavender p-10" aria-hidden="true">
          <div className="text-center"><LotusMark size={120} /><p className="mt-4 text-lg font-bold text-brand-700">Pocket Gyna AI</p></div>
        </div>
      </section>

      <SafetyNotice />

      <section aria-labelledby="features">
        <h2 id="features" className="text-2xl font-bold">What you can do</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard icon={BookOpen} title="Reviewed education">Short, plain-language articles with sources and review dates.</FeatureCard>
          <FeatureCard icon={CalendarHeart} title="Private journal">Optionally record flow, symptoms and pain. You can export or delete it any time.</FeatureCard>
          <FeatureCard icon={FlaskConical} title="Transparent AI research">An admin dashboard shows dataset facts, model metrics and limitations. No personal predictions.</FeatureCard>
          <FeatureCard icon={ShieldCheck} title="Privacy first">Minimal data, separate consent, and no health-based advertising.</FeatureCard>
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="text-2xl font-bold">How it works</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <li key={n} className="card flex gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white" aria-hidden="true">{n}</span>
              <div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-muted">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <SponsorPlaceholder enabled={settings?.sponsorPlaceholderEnabled} />
    </div>
  );
}
