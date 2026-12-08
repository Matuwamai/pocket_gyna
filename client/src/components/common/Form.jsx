import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const inputCls = "t w-full min-h-11 rounded-xl border border-[#cdbbe0] bg-white px-3 py-2 text-ink placeholder:text-muted focus:border-brand-500 aria-[invalid=true]:border-red-700";

export function FormField({ label, error, hint, required, children, htmlFor }) {
  const id = useId();
  const fieldId = htmlFor || id;
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-semibold text-heading">
        {label} {required ? <span aria-hidden="true" className="text-red-700">*</span> : <span className="font-normal text-muted">(optional)</span>}
      </label>
      {typeof children === "function" ? children({ id: fieldId, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined }) : children}
      {hint && !error && <p id={`${fieldId}-hint`} className="text-xs text-muted">{hint}</p>}
      {error && <p id={`${fieldId}-err`} role="alert" className="text-sm font-medium text-red-800">{error}</p>}
    </div>
  );
}

export function TextField({ label, error, hint, required, ...input }) {
  return (
    <FormField label={label} error={error} hint={hint} required={required}>
      {(a11y) => <input {...a11y} {...input} required={required} className={inputCls} />}
    </FormField>
  );
}

export function DateField(props) {
  return <TextField type="date" {...props} />;
}

export function PasswordField({ label = "Password", error, hint, required = true, ...input }) {
  const [show, setShow] = useState(false);
  return (
    <FormField label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <div className="relative">
          <input {...a11y} {...input} required={required} type={show ? "text" : "password"} className={`${inputCls} pr-12`} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-brand-700">
            {show ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      )}
    </FormField>
  );
}

export function TextArea({ label, error, hint, required, ...input }) {
  return (
    <FormField label={label} error={error} hint={hint} required={required}>
      {(a11y) => <textarea {...a11y} {...input} rows={input.rows || 3} className={inputCls} />}
    </FormField>
  );
}

export function SelectField({ label, error, hint, required, children, ...input }) {
  return (
    <FormField label={label} error={error} hint={hint} required={required}>
      {(a11y) => <select {...a11y} {...input} className={inputCls}>{children}</select>}
    </FormField>
  );
}

export function Checkbox({ label, error, children, ...input }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3">
        <input id={id} type="checkbox" {...input} aria-invalid={error ? true : undefined} className="mt-1 h-5 w-5 shrink-0 rounded border-[#cdbbe0] accent-[#51247A]" />
        <label htmlFor={id} className="text-sm text-ink">{label || children}</label>
      </div>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-red-800">{error}</p>}
    </div>
  );
}
