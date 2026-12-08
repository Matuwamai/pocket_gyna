import { useQuery } from "@tanstack/react-query";
import { get } from "../../services/api.js";
import { Alert, ErrorState, LoadingSkeleton } from "../../components/common/Feedback.jsx";
import { ExperimentalLabel } from "../../components/common/Safety.jsx";
import { ConfusionMatrixTable, DatasetSummaryCard, ModelComparisonTable, ModelMetricCard } from "../../components/admin/ResearchCards.jsx";

export default function AdminAiLab() {
  const q = useQuery({ queryKey: ["admin", "ai"], queryFn: () => get("/admin/ai-research/summary"), retry: false });
  return (
    <div className="space-y-6">
      <div role="note" className="rounded-xl border-2 border-brand-700 bg-white p-4"><div className="flex flex-wrap items-center gap-3"><ExperimentalLabel /><p className="text-sm font-semibold">Experimental research only. Not clinically validated. Not for diagnosis or treatment decisions.</p></div></div>
      {q.isLoading && <LoadingSkeleton lines={5} />}
      {q.error?.code === "AI_SERVICE_UNAVAILABLE" && <Alert tone="warning" title="AI research service is offline">{q.error.message} Start it with <code>uvicorn app.main:app --port 8000</code> in <code>ai-service</code>. <button onClick={() => q.refetch()} className="font-semibold underline">Retry</button></Alert>}
      {q.isError && q.error?.code !== "AI_SERVICE_UNAVAILABLE" && <ErrorState error={q.error} onRetry={q.refetch} />}
      {q.data && <Report r={q.data} />}
    </div>
  );
}

function Report({ r }) {
  return (
    <>
      {r.reportSource !== "TRAINING_PIPELINE" && <Alert tone="info" title="Figures supplied in the specification">{r.reportNote}</Alert>}
      <DatasetSummaryCard report={r} />
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label={`Cross-validation metrics for ${r.bestBaseline}`}>
        <ModelMetricCard label="CV accuracy" value={r.crossValidation.accuracy} /><ModelMetricCard label="Precision" value={r.crossValidation.precision} />
        <ModelMetricCard label="Recall" value={r.crossValidation.recall} /><ModelMetricCard label="F1" value={r.crossValidation.f1} /><ModelMetricCard label="ROC-AUC" value={r.crossValidation.rocAuc} />
      </section>
      <p className="text-sm text-muted">Best initial baseline: <strong>{r.bestBaseline}</strong>. {r.bestBaselineReason}</p>
      <ModelComparisonTable models={r.models} best={r.bestBaseline} />
      {r.interpretation?.length > 0 && <ul className="card list-disc space-y-1 p-5 pl-9 text-sm">{r.interpretation.map((t) => <li key={t}>{t}</li>)}</ul>}
      <ConfusionMatrixTable matrix={r.confusionMatrix} note={r.confusionMatrixNote} heldOut={r.heldOutTest} />
      <section className="card p-5" aria-labelledby="ver"><h2 id="ver" className="text-lg font-bold">Model version</h2>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          {[["Report version", r.reportVersion], ["Version", r.model?.version], ["Training date", r.model?.trainingDate], ["Random seed", r.model?.randomSeed], ["Dataset fingerprint", r.model?.datasetFingerprint],
            ["Package versions", r.model?.packageVersions ? Object.entries(r.model.packageVersions).map(([k, v]) => `${k} ${v}`).join(", ") : null]].map(([k, v]) => (
            <div key={k}><dt className="font-semibold">{k}</dt><dd className="break-all text-muted">{v ?? "Not available. Run the training pipeline."}</dd></div>))}
        </dl></section>
      <section className="card border-amber-700 p-5" aria-labelledby="a"><h2 id="a" className="text-lg font-bold">Dataset A: excluded</h2>
        <p className="mt-1 text-sm">{r.datasetA.warning}</p>{r.datasetA.rows && <p className="mt-1 text-sm text-muted">{r.datasetA.rows} rows, {r.datasetA.columns} columns; label counts {JSON.stringify(r.datasetA.labelCounts)} with unknown meanings.</p>}</section>
      <section className="card p-5" aria-labelledby="lim"><h2 id="lim" className="text-lg font-bold">Limitations</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{r.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        {r.futureRequirements && <><h3 className="mt-4 font-bold">Needed before any clinical claim</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{r.futureRequirements.map((l) => <li key={l}>{l}</li>)}</ul></>}</section>
    </>
  );
}
