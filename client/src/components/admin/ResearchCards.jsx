import { AlertTriangle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatCard } from "../common/Cards.jsx";

const pct = (v) => (v === null || v === undefined ? "n/a" : `${(v * 100).toFixed(2)}%`);
const num = (v) => (v === null || v === undefined ? "n/a" : v.toFixed(4));

export function DatasetSummaryCard({ report }) {
  return (
    <section className="card space-y-4 p-5" aria-labelledby="dataset-b">
      <h2 id="dataset-b" className="text-lg font-bold">Dataset B profile <span className="text-sm font-normal text-muted">({report.dataset})</span></h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Rows" value={report.rows.toLocaleString()} />
        <StatCard label="Positive (1)" value={report.positiveCount.toLocaleString()} hint={pct(report.positiveCount / report.rows)} />
        <StatCard label="Negative (0)" value={report.negativeCount.toLocaleString()} hint={pct(report.negativeCount / report.rows)} />
        <StatCard label="Majority-class accuracy" value={pct(report.majorityClassAccuracy)} hint="Accuracy must beat this" />
      </div>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Features</dt><dd className="text-muted">{(report.features || []).join(", ")}</dd></div>
        <div><dt className="font-semibold">Age range</dt><dd className="text-muted">{report.ageRange ? `${report.ageRange.min}–${report.ageRange.max} (adults only)` : "n/a"}</dd></div>
        <div><dt className="font-semibold">Label meaning</dt><dd className="text-muted">0 = negative, 1 = positive. {report.labelMeaningSource}.</dd></div>
        <div><dt className="font-semibold">Report source</dt><dd className="text-muted">{report.reportSource === "TRAINING_PIPELINE" ? "Reproducible pipeline" : "Supplied in the build specification (not regenerated)"}</dd></div>
      </dl>
      <DataQualityWarning quality={report.dataQuality} />
      <div className="h-56 w-full" role="img" aria-label={`Class balance: ${report.negativeCount} negative, ${report.positiveCount} positive`}>
        <ResponsiveContainer>
          <BarChart data={[{ name: "Negative (0)", count: report.negativeCount }, { name: "Positive (1)", count: report.positiveCount }]}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#51247A" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function DataQualityWarning({ quality }) {
  const unaudited = quality?.missingValues == null || quality?.duplicateRows == null;
  return (
    <div role="note" className="flex gap-3 rounded-xl border-l-4 border-amber-700 bg-amber-50 p-3 text-sm text-amber-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p>{unaudited && <strong>Missing-value and duplicate checks have not been run by this repository&rsquo;s audit. </strong>}{quality?.note}</p>
    </div>
  );
}

export function ModelMetricCard({ label, value }) {
  return <StatCard label={label} value={num(value)} />;
}

export function ModelComparisonTable({ models, best }) {
  const cols = [["cvAccuracy", "CV accuracy"], ["precision", "Precision"], ["recall", "Recall"], ["f1", "F1"], ["rocAuc", "ROC-AUC"]];
  return (
    <section className="card space-y-4 p-5" aria-labelledby="models">
      <h2 id="models" className="text-lg font-bold">Model comparison (5-fold cross-validation)</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <caption className="sr-only">Baseline model cross-validation metrics</caption>
          <thead><tr className="border-b text-left"><th scope="col" className="py-2 pr-3">Model</th>{cols.map(([k, l]) => <th key={k} scope="col" className="px-2 py-2 text-right">{l}</th>)}</tr></thead>
          <tbody>{models.map((m) => (
            <tr key={m.name} className={`border-b last:border-0 ${m.name === best ? "bg-lavender font-semibold" : ""}`}>
              <th scope="row" className="py-2 pr-3 text-left">{m.name}{m.name === best && <span className="ml-2 rounded-full bg-brand-700 px-2 py-0.5 text-[10px] text-white">best by ROC-AUC</span>}</th>
              {cols.map(([k]) => <td key={k} className="px-2 py-2 text-right tabular-nums">{num(m[k])}</td>)}
            </tr>))}</tbody>
        </table>
      </div>
      <div className="h-64 w-full" role="img" aria-label="Chart of precision, recall and ROC-AUC per model; values are in the table above">
        <ResponsiveContainer>
          <BarChart data={models}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis domain={[0, 1]} /><Tooltip /><Legend />
            <Bar dataKey="precision" fill="#8A4DB5" /><Bar dataKey="recall" fill="#F6C5DE" /><Bar dataKey="rocAuc" name="ROC-AUC" fill="#51247A" /></BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function ConfusionMatrixTable({ matrix, note, heldOut }) {
  return (
    <section className="card space-y-3 p-5" aria-labelledby="cm">
      <h2 id="cm" className="text-lg font-bold">Selected baseline: confusion matrix</h2>
      {!matrix ? <p className="rounded-xl bg-lavender p-4 text-sm">{note || "Not available yet."}</p> : (
        <>
          <table className="w-full max-w-md text-sm">
            <caption className="sr-only">Confusion matrix on the held-out test split</caption>
            <thead><tr><td /><th scope="col" className="p-2">Predicted 0</th><th scope="col" className="p-2">Predicted 1</th></tr></thead>
            <tbody>
              <tr><th scope="row" className="p-2 text-left">Actual 0</th><td className="border p-3 text-center">{matrix.tn} <span className="block text-xs text-muted">true neg.</span></td><td className="border p-3 text-center">{matrix.fp} <span className="block text-xs text-muted">false pos.</span></td></tr>
              <tr><th scope="row" className="p-2 text-left">Actual 1</th><td className="border p-3 text-center">{matrix.fn} <span className="block text-xs text-muted">false neg.</span></td><td className="border p-3 text-center">{matrix.tp} <span className="block text-xs text-muted">true pos.</span></td></tr>
            </tbody>
          </table>
          {heldOut && <p className="text-sm text-muted">Held-out test ({heldOut.rows} rows): sensitivity {num(heldOut.sensitivity)}, specificity {num(heldOut.specificity)}, precision {num(heldOut.precision)}, F1 {num(heldOut.f1)}, ROC-AUC {num(heldOut.rocAuc)}.</p>}
        </>
      )}
    </section>
  );
}
