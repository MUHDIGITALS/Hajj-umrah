import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useSearchParams } from "../../router";
import { Badge, Btn, Field, Modal, Notice, errMsg, fmtDateTime, label, opts, slugify, useFeedback, type Rec } from "./kit";
import Crud, { BookingPicker } from "./Crud";

const TYPES = ["passport", "visa", "ticket", "hotel_voucher", "insurance", "receipt", "other"];
const TYPE_LABEL: Record<string, string> = { ticket: "Flight ticket", hotel_voucher: "Hotel confirmation", insurance: "Travel insurance", receipt: "Receipt / other supporting", other: "Other supporting document" };
const typeLabel = (t: string) => TYPE_LABEL[t] ?? label(t).replace(/^./, (c) => c.toUpperCase());
const MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX = 10 * 1024 * 1024;
const BUCKET = "travel-documents";

export default function Documents() {
  const { can, session } = useAuth();
  const { toast } = useFeedback();
  const booking = useSearchParams().get("booking");
  const [n, setN] = useState(0);
  const [up, setUp] = useState<{ replace?: Rec } | null>(null);
  const manage = can("documents.manage");
  const open = async (r: Rec, download: boolean) => {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(r.storage_path, 60, download ? { download: r.file_name } : undefined);
    if (error || !data) return toast("You cannot open this document.", "bad");
    void supabase.rpc("log_staff_event", { p_action: download ? "document_download" : "document_view", p_entity: "documents", p_entity_id: r.id });
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };
  const setStatus = async (r: Rec, status: string) => {
    const { error } = await supabase.from("documents").update({ status }).eq("id", r.id);
    if (error) toast(errMsg(error), "bad"); else { toast("Document status updated."); setN((x) => x + 1); }
  };
  return (
    <>
      <Notice tone="info">Documents are stored privately and opened only through short-lived secure links. Passport scans are visible only to staff with passport access. Each view and download is logged.</Notice>
      <Crud<Rec> key={n} table="documents" select="*, bookings(reference,lead_name), booking_travellers(full_name)" title="Travel Documents" noun="document" subtitle="Passports, visas, tickets, hotel confirmations and supporting documents."
        orderBy={{ col: "created_at" }} searchCols={["file_name", "note"]} searchPlaceholder="File name or note" where={booking ? { booking_id: booking } : undefined}
        filters={[{ name: "doc_type", label: "Category", options: TYPES.filter((t) => t !== "passport" || can("pilgrims.sensitive")).map((t) => ({ value: t, label: typeLabel(t) })) }, { name: "status", label: "Status", options: opts(["pending", "verified", "rejected", "expired"]) }]}
        headerActions={manage ? <Btn kind="gold" icon="upload" onClick={() => setUp({})}>Upload document</Btn> : undefined}
        columns={[{ key: "t", header: "Category", render: (r) => typeLabel(r.doc_type) }, { key: "f", header: "File", render: (r) => <>{r.file_name}<span className="ad-sub">v{r.version} · {r.size_bytes ? `${Math.round(r.size_bytes / 1024)} KB` : ""}</span></> },
          { key: "b", header: "Booking / pilgrim", render: (r) => <>{r.bookings?.reference}<span className="ad-sub">{r.booking_travellers?.full_name ?? r.bookings?.lead_name}</span></> }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }, { key: "u", header: "Uploaded", render: (r) => fmtDateTime(r.created_at) }]}
        rowActions={(r) => (<>
          <Btn size="sm" icon="eye" onClick={() => open(r, false)}>View</Btn><Btn size="sm" icon="download" aria-label="Download" onClick={() => open(r, true)} />
          {manage && r.status === "pending" && <><Btn size="sm" icon="check" onClick={() => setStatus(r, "verified")}>Verify</Btn><Btn size="sm" kind="danger" onClick={() => setStatus(r, "rejected")}>Reject</Btn></>}
          {manage && <Btn size="sm" onClick={() => setUp({ replace: r })}>Replace</Btn>}
        </>)} fields={[]} />
      {up && <Upload replace={up.replace} defaultBooking={booking} uid={session!.user.id} onClose={() => setUp(null)} onDone={() => { setUp(null); setN((x) => x + 1); }} />}
    </>
  );
}

function Upload({ replace, defaultBooking, uid, onClose, onDone }: { replace?: Rec; defaultBooking: string | null; uid: string; onClose: () => void; onDone: () => void }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [bk, setBk] = useState<string | null>(replace?.booking_id ?? defaultBooking);
  const [trav, setTrav] = useState<Rec[]>([]);
  const [tid, setTid] = useState<string>(replace?.traveller_id ?? "");
  const [type, setType] = useState<string>(replace?.doc_type ?? "ticket");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!bk) { setTrav([]); return; } supabase.from("booking_travellers").select("id,full_name").eq("booking_id", bk).then(({ data }) => setTrav(data ?? [])); }, [bk]);
  const go = async () => {
    setErr("");
    if (!bk || !file) return;
    if (!MIME.includes(file.type)) return setErr("Only PDF, JPG, PNG or WebP files are allowed.");
    if (file.size > MAX) return setErr("The file must be 10 MB or smaller.");
    setBusy(true);
    const path = `${bk}/${type}/${crypto.randomUUID()}-${slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 50) || "file"}.${file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { setBusy(false); return setErr(errMsg(up.error)); }
    const { error } = await supabase.from("documents").insert({ booking_id: bk, traveller_id: tid || null, doc_type: type, file_name: file.name.slice(0, 200), storage_path: path, mime_type: file.type, size_bytes: file.size, uploaded_by: uid, note: note || null, version: replace ? Number(replace.version) + 1 : 1, replaces_id: replace?.id ?? null });
    if (error) { await supabase.storage.from(BUCKET).remove([path]); setBusy(false); return setErr(errMsg(error)); }
    if (replace) await supabase.from("documents").update({ status: "expired" }).eq("id", replace.id);
    setBusy(false); toast(replace ? "New version uploaded." : "Document uploaded."); onDone();
  };
  return (
    <Modal title={replace ? `Replace ${typeLabel(replace.doc_type)}` : "Upload document"} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={busy || !bk || !file} onClick={go}>{busy ? "Uploading…" : "Upload"}</Btn></>}>
      {err && <Notice tone="bad">{err}</Notice>}
      <div className="ad-form" style={{ gridTemplateColumns: "1fr" }}>
        {replace ? <p>Booking linked to the document being replaced. The old version is kept in history and marked expired.</p> : <BookingPicker value={bk} onChange={setBk} />}
        <Field label="Pilgrim (optional)"><select value={tid} onChange={(e) => setTid(e.target.value)} disabled={!!replace}><option value="">Whole booking</option>{trav.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
        <Field label="Category"><select value={type} onChange={(e) => setType(e.target.value)} disabled={!!replace}>{TYPES.filter((t) => t !== "passport" || can("pilgrims.sensitive")).map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}</select></Field>
        <Field label="File (PDF, JPG, PNG, WebP · max 10 MB)" required><input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
        <Field label="Note"><input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
