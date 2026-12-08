import { Pencil, Trash2 } from "lucide-react";
import { FLOW, SYMPTOM_LABELS, fmtDate } from "../../features/journal/constants.js";

export function JournalEntryCard({ entry, onEdit, onDelete }) {
  return (
    <article className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-heading">{fmtDate(entry.entryDate)}</h3>
          <p className="mt-1 text-sm text-muted">
            Flow: {entry.flowLevel ? FLOW[entry.flowLevel] : "not recorded"}
            {entry.painSeverity !== null && entry.painSeverity !== undefined ? ` · Pain: ${entry.painSeverity}/10` : ""}
          </p>
        </div>
        {(onEdit || onDelete) && (
          <div className="flex gap-1">
            {onEdit && <button onClick={() => onEdit(entry)} aria-label={`Edit entry from ${fmtDate(entry.entryDate)}`} className="rounded-lg p-2.5 text-brand-700 hover:bg-lavender"><Pencil className="h-4 w-4" aria-hidden="true" /></button>}
            {onDelete && <button onClick={() => onDelete(entry)} aria-label={`Delete entry from ${fmtDate(entry.entryDate)}`} className="rounded-lg p-2.5 text-red-800 hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>}
          </div>
        )}
      </div>
      {entry.symptoms?.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Symptoms">
          {entry.symptoms.map((s) => <li key={s} className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-brand-700">{SYMPTOM_LABELS[s] || s}</li>)}
        </ul>
      )}
      {entry.notes && <p className="mt-3 whitespace-pre-wrap text-sm">{entry.notes}</p>}
    </article>
  );
}
