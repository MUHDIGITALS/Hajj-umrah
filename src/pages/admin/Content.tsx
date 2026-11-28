import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useSearchParams } from "../../router";
import { Badge, Btn, Field, Modal, Notice, errMsg, fmtDate, label, opts, slugify, useFeedback, type Rec } from "./kit";
import Crud, { type FieldDef } from "./Crud";

const CATS = ["umrah_preparation", "hajj_preparation", "pilgrim_guidance", "travel_updates", "islamic_reminders", "makkah_madinah"];
const CAT_LABEL: Record<string, string> = { umrah_preparation: "Umrah Preparation", hajj_preparation: "Hajj Preparation", pilgrim_guidance: "Pilgrim Guidance", travel_updates: "Travel Updates", islamic_reminders: "Islamic Reminders", makkah_madinah: "Makkah and Madinah" };

/* ---------------- Travel Journal ---------------- */
export function Journal() {
  const { toast, confirm } = useFeedback();
  const openNew = !!useSearchParams().get("new");
  const [n, setN] = useState(0);
  const [sched, setSched] = useState<Rec | null>(null);
  const move = async (r: Rec, status: string, extra: Rec = {}) => {
    const { error } = await supabase.from("articles").update({ status, ...extra }).eq("id", r.id);
    if (error) toast(errMsg(error), "bad"); else { toast(`Article moved to ${label(status)}.`); setN((x) => x + 1); }
  };
  return (
    <>
      <Crud<Rec> key={n} table="articles" title="Travel Journal" noun="article" openNew={openNew} orderBy={{ col: "updated_at" }} searchCols={["title", "excerpt"]} canCreate canEdit canDelete
        subtitle="Write, review, schedule and publish articles. Nothing goes live without passing through Review."
        notice={<Notice tone="info">Workflow: Draft → In review → Published or Scheduled. Archived articles stay saved but are hidden. Scheduled posts go live automatically once their time arrives.</Notice>}
        filters={[{ name: "status", label: "Status", options: opts(["draft", "in_review", "scheduled", "published", "archived"]) }, { name: "category", label: "Category", options: CATS.map((c) => ({ value: c, label: CAT_LABEL[c] })) }]}
        columns={[{ key: "t", header: "Article", render: (r) => <><b>{r.title}</b><span className="ad-sub">/{r.slug}</span></> }, { key: "c", header: "Category", render: (r) => CAT_LABEL[r.category] ?? label(r.category) },
          { key: "s", header: "Status", render: (r) => <><Badge status={r.status} />{r.status === "scheduled" && <span className="ad-sub">{fmtDate(r.scheduled_at)}</span>}</> }, { key: "p", header: "Published", render: (r) => fmtDate(r.published_at) }, { key: "u", header: "Updated", render: (r) => fmtDate(r.updated_at) }]}
        rowActions={(r) => (<>
          {r.status === "draft" && <Btn size="sm" onClick={() => move(r, "in_review")}>Submit for review</Btn>}
          {r.status === "in_review" && <><Btn size="sm" kind="primary" onClick={async () => { if (await confirm({ title: `Publish "${r.title}"?`, text: "It becomes visible on the website now.", confirmLabel: "Publish" })) move(r, "published"); }}>Publish</Btn><Btn size="sm" onClick={() => setSched(r)}>Schedule</Btn><Btn size="sm" kind="ghost" onClick={() => move(r, "draft")}>Back to draft</Btn></>}
          {(r.status === "published" || r.status === "scheduled") && <Btn size="sm" onClick={() => move(r, "draft", { scheduled_at: null })}>Unpublish</Btn>}
          {r.status !== "archived" ? <Btn size="sm" kind="ghost" onClick={() => move(r, "archived")}>Archive</Btn> : <Btn size="sm" onClick={() => move(r, "draft")}>Restore</Btn>}
          {r.status === "published" && <a className="ad-btn ad-btn--sm ad-btn--secondary" href={`/journal/${r.slug}`} target="_blank" rel="noopener noreferrer"><span>View</span></a>}
        </>)}
        toRow={(v) => ({ ...v, slug: v.slug || slugify(String(v.title ?? "")) })}
        validate={(v) => (v.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(v.slug)) ? "The web address may use lowercase letters, numbers and hyphens only." : null)}
        fields={[
          { name: "title", label: "Title", type: "text", required: true, max: 160 }, { name: "slug", label: "Web address (slug)", type: "text", help: "Leave blank to create it from the title." },
          { name: "category", label: "Category", type: "select", required: true, options: CATS.map((c) => ({ value: c, label: CAT_LABEL[c] })) }, { name: "author_name", label: "Author name", type: "text" },
          { name: "excerpt", label: "Excerpt", type: "textarea", rows: 2, max: 300, help: "A one or two sentence summary shown in lists." }, { name: "body", label: "Article content", type: "textarea", rows: 14, required: true, help: "Separate paragraphs with a blank line." },
          { name: "cover_path", label: "Featured image", type: "image", folder: "journal" }, { name: "cover_alt", label: "Image description (alt text)", type: "text" },
          { name: "seo_title", label: "SEO title", type: "text", max: 70, help: "Up to about 60 characters." }, { name: "meta_description", label: "Meta description", type: "textarea", rows: 2, max: 170, help: "Up to about 155 characters." },
          { name: "featured", label: "Feature this article", type: "check" }] as FieldDef[]} />
      {sched && <Schedule r={sched} onClose={() => setSched(null)} onDone={() => { setSched(null); setN((x) => x + 1); }} />}
    </>
  );
}

function Schedule({ r, onClose, onDone }: { r: Rec; onClose: () => void; onDone: () => void }) {
  const { toast } = useFeedback();
  const [when, setWhen] = useState("");
  return (
    <Modal title={`Schedule "${r.title}"`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!when || new Date(when) <= new Date()} onClick={async () => {
      const { error } = await supabase.from("articles").update({ status: "scheduled", scheduled_at: new Date(when).toISOString() }).eq("id", r.id);
      if (error) toast(errMsg(error), "bad"); else { toast("Article scheduled."); onDone(); } }}>Schedule</Btn></>}>
      <Field label="Publish on" required help="Must be in the future."><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
    </Modal>
  );
}

/* ---------------- Gallery & media ---------------- */
const EMBED = /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)[\w-]+/;
export function Gallery() {
  const { toast } = useFeedback();
  const openNew = !!useSearchParams().get("new");
  const [n, setN] = useState(0);
  const patch = async (r: Rec, p: Rec, ok: string) => { const { error } = await supabase.from("gallery_assets").update(p).eq("id", r.id); if (error) toast(errMsg(error), "bad"); else { toast(ok); setN((x) => x + 1); } };
  return (
    <Crud<Rec> key={n} table="gallery_assets" title="Gallery & Media" noun="media item" openNew={openNew} orderBy={{ col: "sort_order", asc: true }} searchCols={["caption", "album", "category"]} canCreate canEdit canDelete
      subtitle="Images and approved video embeds. Nothing is public until it is approved, and approval needs confirmed consent."
      notice={<Notice tone="warn">Do not publish photographs of identifiable pilgrims unless they have given permission. Tick the consent box only when that permission is on file. Videos are added as embeds from YouTube or Vimeo.</Notice>}
      filters={[{ name: "approved", label: "Approval", bool: true, options: [{ value: "yes", label: "Approved (public)" }, { value: "no", label: "Not approved" }] }, { name: "archived", label: "Archive", bool: true, options: [{ value: "no", label: "Active" }, { value: "yes", label: "Archived" }] }, { name: "kind", label: "Type", options: [{ value: "image", label: "Image" }, { value: "video", label: "Video" }] }]}
      columns={[{ key: "c", header: "Caption", render: (r) => <>{r.caption ?? <i>No caption</i>}<span className="ad-sub">{label(r.kind)}{r.album ? ` · ${r.album}` : ""}{r.category ? ` · ${r.category}` : ""}</span></> }, { key: "o", header: "Order", className: "num", render: (r) => r.sort_order },
        { key: "k", header: "Consent", render: (r) => <Badge status={r.consent_confirmed ? "ok" : "gold"} text={r.consent_confirmed ? "Confirmed" : "Not confirmed"} /> }, { key: "s", header: "Status", render: (r) => (r.archived ? <Badge status="archived" /> : <Badge status={r.approved ? "published" : "pending"} text={r.approved ? "Public" : "Awaiting approval"} />) }]}
      rowActions={(r) => (<>
        <Btn size="sm" icon="left" aria-label="Move earlier" onClick={() => patch(r, { sort_order: Number(r.sort_order) - 1 }, "Moved earlier.")} /><Btn size="sm" icon="right" aria-label="Move later" onClick={() => patch(r, { sort_order: Number(r.sort_order) + 1 }, "Moved later.")} />
        {!r.archived && !r.approved && <Btn size="sm" kind="primary" onClick={() => patch(r, { approved: true }, "Approved and public.")}>Approve</Btn>}{r.approved && <Btn size="sm" onClick={() => patch(r, { approved: false }, "Hidden from the public.")}>Unpublish</Btn>}
        <Btn size="sm" kind="ghost" onClick={() => patch(r, { archived: !r.archived, approved: false }, r.archived ? "Restored." : "Archived.")}>{r.archived ? "Restore" : "Archive"}</Btn></>)}
      validate={(v) => (v.kind === "video" ? (!EMBED.test(String(v.external_url ?? "")) ? "Use a YouTube or Vimeo embed link, e.g. https://www.youtube.com/embed/…" : null) : !v.storage_path ? "Upload an image." : !String(v.alt_text ?? "").trim() ? "Add alternative text describing the image." : null)}
      toRow={(v) => ({ ...v, approved: !!v.approved && !!v.consent_confirmed ? true : false, sort_order: v.sort_order ?? 0, ...(v.kind === "video" ? { storage_path: null } : { external_url: null }) })}
      fields={[{ name: "kind", label: "Type", type: "select", required: true, options: [{ value: "image", label: "Image" }, { value: "video", label: "Video (embed)" }], defaultValue: "image" },
        { name: "storage_path", label: "Image", type: "image", folder: "gallery", showWhen: (v) => v.kind !== "video" }, { name: "external_url", label: "Video embed link", type: "text", showWhen: (v) => v.kind === "video", help: "Approved sources: YouTube and Vimeo embeds." },
        { name: "caption", label: "Caption", type: "text", wide: true }, { name: "alt_text", label: "Alternative text", type: "text", help: "Describe the picture for people using screen readers." }, { name: "album", label: "Album", type: "text" }, { name: "category", label: "Category", type: "text" },
        { name: "sort_order", label: "Display order", type: "number", defaultValue: 0 }, { name: "consent_confirmed", label: "Everyone identifiable in this media has given permission for it to be published", type: "check" },
        { name: "approved", label: "Approve for the public website (needs consent)", type: "check" }] as FieldDef[]} />
  );
}

/* ---------------- Testimonials ---------------- */
export function Testimonials() {
  const { toast } = useFeedback();
  const [n, setN] = useState(0);
  const setStatus = async (r: Rec, status: string) => { const { error } = await supabase.from("testimonials").update({ status }).eq("id", r.id); if (error) toast(errMsg(error), "bad"); else { toast(`Testimonial ${status}.`); setN((x) => x + 1); } };
  return (
    <Crud<Rec> key={n} table="testimonials" title="Testimonials" noun="testimonial" orderBy={{ col: "created_at" }} searchCols={["display_name", "quote"]} canCreate canEdit canDelete
      subtitle="Only real words from real customers, with their consent. Nothing is made up and nothing is public until approved."
      notice={<Notice tone="warn">Add a testimonial only if the customer agreed to it being published under the name shown. A photo may be attached only where they separately agreed.</Notice>}
      filters={[{ name: "status", label: "Status", options: opts(["pending", "approved", "rejected", "unpublished"]) }]}
      columns={[{ key: "n", header: "Customer", render: (r) => <><b>{r.display_name}</b><span className="ad-sub">{r.journey}</span></> }, { key: "q", header: "Testimonial", render: (r) => <span style={{ display: "block", maxWidth: 420 }}>{r.quote}</span> }, { key: "c", header: "Consent", render: (r) => <Badge status={r.consent_confirmed ? "ok" : "gold"} text={r.consent_confirmed ? "Confirmed" : "Missing"} /> }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }]}
      rowActions={(r) => (<>{r.status !== "approved" && r.status !== "rejected" && <Btn size="sm" kind="primary" onClick={() => setStatus(r, "approved")}>Approve</Btn>}{r.status === "pending" && <Btn size="sm" kind="danger" onClick={() => setStatus(r, "rejected")}>Reject</Btn>}{r.status === "approved" && <Btn size="sm" onClick={() => setStatus(r, "unpublished")}>Unpublish</Btn>}{["rejected", "unpublished"].includes(r.status) && <Btn size="sm" onClick={() => setStatus(r, "pending")}>Reopen</Btn>}</>)}
      validate={(v) => (v.status === "approved" && !v.consent_confirmed ? "Confirm the customer's consent before approving." : v.image_path && !v.image_consent ? "A photo needs separate consent." : null)}
      fields={[{ name: "display_name", label: "Approved display name", type: "text", required: true, help: "Exactly how the customer agreed to be named, e.g. 'Amina B.'" }, { name: "journey", label: "Journey", type: "text", placeholder: "e.g. Umrah, January", help: "Only describe a trip that really took place." },
        { name: "quote", label: "Testimonial text", type: "textarea", required: true, rows: 5 }, { name: "consent_confirmed", label: "The customer has agreed to this testimonial being published", type: "check" },
        { name: "image_path", label: "Photo (only with consent)", type: "image", folder: "testimonials" }, { name: "image_consent", label: "The customer has agreed to their photo being published", type: "check" },
        { name: "status", label: "Status", type: "select", options: opts(["pending", "approved", "rejected", "unpublished"]), defaultValue: "pending" }] as FieldDef[]} />
  );
}

/* ---------------- FAQs ---------------- */
export function Faqs() {
  return (
    <Crud<Rec> table="faqs" title="FAQs" noun="FAQ" orderBy={{ col: "sort_order", asc: true }} searchCols={["question", "answer", "section"]} canCreate canEdit canDelete
      subtitle="Frequently asked questions shown on the website. Use the section name “home” to show a question on the homepage."
      filters={[{ name: "published", label: "Published", bool: true, options: [{ value: "yes", label: "Published" }, { value: "no", label: "Hidden" }] }]}
      columns={[{ key: "q", header: "Question", render: (r) => <><b>{r.question}</b><span className="ad-sub">{label(r.section)}</span></> }, { key: "o", header: "Order", className: "num", render: (r) => r.sort_order }, { key: "p", header: "Status", render: (r) => <Badge status={r.published ? "published" : "draft"} text={r.published ? "Published" : "Hidden"} /> }]}
      fields={[{ name: "section", label: "Section", type: "text", required: true, help: "e.g. general, booking, hajj, visa, home" }, { name: "question", label: "Question", type: "text", required: true, wide: true }, { name: "answer", label: "Answer", type: "textarea", required: true, rows: 5 },
        { name: "sort_order", label: "Display order", type: "number", defaultValue: 0 }, { name: "published", label: "Show on the website", type: "check", defaultValue: true }] as FieldDef[]} />
  );
}
