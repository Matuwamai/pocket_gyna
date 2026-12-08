import { PrimaryButton } from "../../components/common/Buttons.jsx";
import { Alert, EmptyState } from "../../components/common/Feedback.jsx";

export function NotFoundPage() {
  return <EmptyState title="Page not found" action={<PrimaryButton to="/">Back to home</PrimaryButton>}>That page does not exist or has moved.</EmptyState>;
}

// Payment status is decided ONLY by a verified server webhook, never by a browser redirect.
export function PaymentCallbackPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Payment status</h1>
      <Alert tone="info" title="Demonstration mode">No real payment is processed in this demonstration. If live payments are ever enabled, access is granted only after the server verifies the provider&rsquo;s signed notification, not from this page.</Alert>
      <PrimaryButton to="/pricing">Back to pricing</PrimaryButton>
    </div>
  );
}
