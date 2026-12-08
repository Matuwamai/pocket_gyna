import { Alert } from "../../components/common/Feedback.jsx";
import { DemoLabel, ExperimentalLabel, SafetyNotice } from "../../components/common/Safety.jsx";

export default function ScreeningInfoPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap gap-2"><ExperimentalLabel /><DemoLabel>Synthetic demo notice</DemoLabel></div>
      <h1 className="text-3xl font-extrabold">Screening information</h1>
      <p className="leading-relaxed">
        Pocket Gyna AI includes an <strong>experimental research demonstration</strong> that explores whether simple structured data can help describe patterns in research datasets. This page explains its purpose and its limits.
      </p>
      <Alert tone="warning" title="There is no health questionnaire for visitors">
        We do not collect visitors&rsquo; menstrual, fertility, diagnosis or other personal health information on this page, and the public app never produces a personal score, probability, or Low/Medium/High result.
      </Alert>
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Purpose</h2>
        <p className="leading-relaxed">The AI research lab is visible only to administrators. It shows dataset size, class balance, model comparison and limitations so that students, judges and partners can see how the research is being approached openly.</p>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Limits</h2>
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          <li>Not clinically validated and not suitable for individual diagnosis or treatment decisions.</li>
          <li>Datasets have not been verified for diagnostic standard, permissions or patient-level independence.</li>
          <li>Research datasets cover adults only, so nothing is known about adolescents.</li>
        </ul>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Consent</h2>
        <p className="leading-relaxed">Optional research consent is always separate from the privacy notice, can be withdrawn at any time, and diary entries are never silently reused for model training.</p>
      </section>
      <SafetyNotice />
    </div>
  );
}
