import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, patch, post, fieldErrors } from "../../services/api.js";
import { Alert, EmptyState, ErrorState, LoadingSkeleton, Modal, useToast } from "../../components/common/Feedback.jsx";
import { SelectField, TextArea, TextField } from "../../components/common/Form.jsx";
import { PrimaryButton, SecondaryButton } from "../../components/common/Buttons.jsx";

const blank = { title: "", summary: "", bodyMarkdown: "", categoryId: "", refs: "", reviewStatus: "UNREVIEWED", reviewedBy: "", reviewedAt: "" };
const parseRefs = (t) => t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [title, url] = l.split("|").map((x) => x.trim()); return url ? { title, url } : { title }; });
const refsText = (r) => (r || []).map((x) => (x.url ? `${x.title} | ${x.url}` : x.title)).join("\n");

function ArticleEditor({ article, categories, onClose }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState(article ? { title: article.title, summary: article.summary, bodyMarkdown: article.bodyMarkdown, categoryId: article.categoryId, refs: refsText(article.sourceReferences),
    reviewStatus: article.reviewStatus, reviewedBy: article.reviewedBy || "", reviewedAt: article.reviewedAt ? article.reviewedAt.slice(0, 10) : "" } : { ...blank, categoryId: categories[0]?.id || "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: async (action) => {
      const content = { title: v.title.trim(), summary: v.summary.trim(), bodyMarkdown: v.bodyMarkdown.trim(), categoryId: v.categoryId, sourceReferences: parseRefs(v.refs) };
      if (!article) return post("/admin/articles", content);
      return patch(`/admin/articles/${article.id}`, { ...content, reviewStatus: v.reviewStatus, reviewedBy: v.reviewedBy.trim() || null,
        reviewedAt: v.reviewedAt ? new Date(`${v.reviewedAt}T12:00:00Z`).toISOString() : null, ...(action === "publish" ? { publish: true } : {}), ...(action === "unpublish" ? { unpublish: true } : {}) });
    },
    onSuccess: (_d, action) => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["education"] }); toast(action === "publish" ? "Article published" : action === "unpublish" ? "Article unpublished" : "Saved"); onClose(); },
    onError: (e) => { setErrors(fieldErrors(e)); setMsg(e.code === "REVIEW_REQUIRED" ? "To publish, set review status to Reviewed and enter the reviewer name and review date." : e.message); },
  });

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate("save"); }} noValidate>
      {msg && <Alert tone="error">{msg}</Alert>}
      <TextField label="Title" required value={v.title} onChange={set("title")} error={errors.title} />
      <SelectField label="Category" required value={v.categoryId} onChange={set("categoryId")} error={errors.categoryId}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
      <TextArea label="Summary" required value={v.summary} onChange={set("summary")} error={errors.summary} />
      <TextArea label="Body (Markdown)" required rows={10} value={v.bodyMarkdown} onChange={set("bodyMarkdown")} error={errors.bodyMarkdown} />
      <TextArea label="References" value={v.refs} onChange={set("refs")} hint="One per line: Title | https://link (link optional). Use reputable sources only." />
      {article && (
        <fieldset className="grid gap-4 rounded-xl border border-[#e6dcf2] bg-lavender p-4 sm:grid-cols-3"><legend className="px-1 text-sm font-bold">Review (required to publish)</legend>
          <SelectField label="Review status" value={v.reviewStatus} onChange={set("reviewStatus")}><option value="UNREVIEWED">Unreviewed</option><option value="IN_REVIEW">In review</option><option value="REVIEWED">Reviewed</option></SelectField>
          <TextField label="Reviewer" value={v.reviewedBy} onChange={set("reviewedBy")} hint="Qualified reviewer's name" />
          <TextField label="Reviewed on" type="date" value={v.reviewedAt} onChange={set("reviewedAt")} /></fieldset>)}
      <div className="flex flex-wrap gap-3">
        <PrimaryButton type="submit" loading={save.isPending}>{article ? "Save draft changes" : "Create draft"}</PrimaryButton>
        {article?.status === "DRAFT" && <SecondaryButton onClick={() => save.mutate("publish")}>Publish</SecondaryButton>}
        {article?.status === "PUBLISHED" && <SecondaryButton onClick={() => save.mutate("unpublish")}>Unpublish</SecondaryButton>}
        <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
      </div>
    </form>
  );
}

export default function AdminArticles() {
  const [editing, setEditing] = useState(undefined); // undefined=closed, null=new
  const list = useQuery({ queryKey: ["admin", "articles"], queryFn: () => get("/admin/articles") });
  const cats = useQuery({ queryKey: ["education", "cats"], queryFn: () => get("/education/categories") });
  if (list.isLoading || cats.isLoading) return <LoadingSkeleton lines={5} />;
  if (list.isError) return <ErrorState error={list.error} onRetry={list.refetch} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted">Articles are drafts by default. Publishing requires a reviewer, review status and date. Editing a live article returns it to draft.</p><PrimaryButton onClick={() => setEditing(null)}>New article</PrimaryButton></div>
      {list.data.length === 0 && <EmptyState title="No articles yet" />}
      <div className="grid gap-3">
        {list.data.map((a) => (
          <article key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div><h3 className="font-bold">{a.title}</h3><p className="text-xs text-muted">{a.category?.name} · <span className={a.status === "PUBLISHED" ? "font-bold text-green-800" : "font-bold text-amber-900"}>{a.status}</span> · {a.reviewStatus.replace("_", " ").toLowerCase()}</p></div>
            <SecondaryButton onClick={() => setEditing(a)}>Edit</SecondaryButton>
          </article>))}
      </div>
      <Modal open={editing !== undefined} title={editing ? "Edit article" : "New article"} onClose={() => setEditing(undefined)}>
        {editing !== undefined && <div className="max-h-[70vh] overflow-y-auto pr-1"><ArticleEditor article={editing} categories={cats.data || []} onClose={() => setEditing(undefined)} /></div>}
      </Modal>
    </div>
  );
}
