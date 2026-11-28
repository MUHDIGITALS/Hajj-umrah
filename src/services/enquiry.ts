import type { EnquiryPayload } from "../types";

export type EnquiryResult = { ok: true; mode: "sent" | "demo" } | { ok: false; message: string };

/**
 * Integration point for booking enquiries.
 *
 * Set VITE_ENQUIRY_ENDPOINT to a server route that validates input again
 * server-side, rate limits, and stores or emails the enquiry. Without it the
 * form runs in demonstration mode and nothing is sent or stored.
 */
export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResult> {
  const endpoint = import.meta.env.VITE_ENQUIRY_ENDPOINT;
  if (!endpoint) {
    await new Promise((r) => setTimeout(r, 700));
    return { ok: true, mode: "demo" };
  }
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(String(res.status));
    return { ok: true, mode: "sent" };
  } catch {
    return { ok: false, message: "We could not send your enquiry. Please try again in a moment." };
  }
}
