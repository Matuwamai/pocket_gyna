import { Alert } from "../../components/common/Feedback.jsx";
import { SafetyNotice } from "../../components/common/Safety.jsx";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">About Pocket Gyna AI</h1>
      <p className="leading-relaxed">
        <strong>Mission.</strong> Many people do not recognise when persistent menstrual or pelvic symptoms deserve professional attention, and reliable, accessible information can be hard to find. Pocket Gyna AI aims to make good-quality education easier to reach and to encourage supportive conversations with trusted adults and health professionals.
      </p>
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Project overview</h2>
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          <li>A reproductive health education library.</li>
          <li>An optional cycle and symptom journal (synthetic data in this demonstration).</li>
          <li>An experimental AI research lab that shows dataset and model metrics for administrators only.</li>
        </ul>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">What this project is not</h2>
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          <li>Not a medical device, diagnostic service or clinical decision-support tool.</li>
          <li>Not clinically validated. It gives no personal risk score or diagnosis.</li>
          <li>No partnerships, endorsements or user numbers are claimed.</li>
        </ul>
      </section>
      <Alert tone="info" title="Roadmap">Future ideas such as USSD, SMS, WhatsApp, voice and clinician-reviewed content need provider accounts, privacy review, clinical governance and testing before they can exist. They are not part of this demonstration.</Alert>
      <SafetyNotice />
    </div>
  );
}
