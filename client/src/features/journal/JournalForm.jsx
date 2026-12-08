import { useState } from "react";
import { DateField, SelectField, TextArea, FormField } from "../../components/common/Form.jsx";
import { PrimaryButton, SecondaryButton } from "../../components/common/Buttons.jsx";
import { Alert } from "../../components/common/Feedback.jsx";
import { FLOW, SYMPTOM_LABELS, todayISO } from "./constants.js";
import { fieldErrors } from "../../services/api.js";

export function JournalForm({ initial, onSubmit, onCancel, submitLabel = "Save entry" }) {
  const [v, setV] = useState({
    entryDate: initial?.entryDate || todayISO(),
    cycleStartDate: initial?.cycleStartDate || "",
    flowLevel: initial?.flowLevel || "",
    symptoms: initial?.symptoms || [],
    painSeverity: initial?.painSeverity ?? "",
    notes: initial?.notes || "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (s) => setV((x) => {
    let next = x.symptoms.includes(s) ? x.symptoms.filter((y) => y !== s) : [...x.symptoms, s];
    if (s === "NONE" && next.includes("NONE")) next = ["NONE"];
    else if (s !== "NONE") next = next.filter((y) => y !== "NONE");
    return { ...x, symptoms: next };
  });

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    const next = {};
    if (!v.entryDate) next.entryDate = "Choose a date.";
    if (v.painSeverity !== "" && (Number(v.painSeverity) < 0 || Number(v.painSeverity) > 10)) next.painSeverity = "Choose a number from 0 to 10.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await onSubmit({
        entryDate: v.entryDate,
        cycleStartDate: v.cycleStartDate || null,
        flowLevel: v.flowLevel || null,
        symptoms: v.symptoms,
        painSeverity: v.painSeverity === "" ? null : Number(v.painSeverity),
        notes: v.notes.trim() || null,
      });
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {formError && <Alert tone="error">{formError}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField label="Date" required value={v.entryDate} onChange={(e) => setV({ ...v, entryDate: e.target.value })} error={errors.entryDate} />
        <DateField label="First day of this period" value={v.cycleStartDate} onChange={(e) => setV({ ...v, cycleStartDate: e.target.value })} error={errors.cycleStartDate} />
      </div>
      <SelectField label="Flow" value={v.flowLevel} onChange={(e) => setV({ ...v, flowLevel: e.target.value })} error={errors.flowLevel}>
        <option value="">Prefer not to say</option>
        {Object.entries(FLOW).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </SelectField>
      <FormField label="Symptoms" error={errors.symptoms}>
        {() => (
          <fieldset className="flex flex-wrap gap-2" aria-label="Symptoms">
            {Object.entries(SYMPTOM_LABELS).map(([k, l]) => {
              const on = v.symptoms.includes(k);
              return (
                <label key={k} className={`t flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500 ${on ? "border-brand-700 bg-brand-700 text-white" : "border-[#cdbbe0] bg-white text-brand-700"}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(k)} />{l}
                </label>
              );
            })}
          </fieldset>
        )}
      </FormField>
      <div className="max-w-xs">
        <SelectField label="Pain (0 = none, 10 = worst)" value={v.painSeverity} onChange={(e) => setV({ ...v, painSeverity: e.target.value })} error={errors.painSeverity}>
          <option value="">Prefer not to say</option>
          {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
        </SelectField>
      </div>
      <TextArea label="Notes" value={v.notes} maxLength={1000} onChange={(e) => setV({ ...v, notes: e.target.value })} error={errors.notes}
        hint="Do not enter names, phone numbers or other identifying information." />
      <div className="flex flex-wrap gap-3">
        <PrimaryButton type="submit" loading={busy}>{submitLabel}</PrimaryButton>
        {onCancel && <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>}
      </div>
    </form>
  );
}
