import { friendlyError, supabase } from "../lib/supabase";

export type ChatSender = "guest" | "staff" | "system";
export interface ChatMsg { id: string; sender: ChatSender; body: string; created_at: string; staff_name?: string | null; internal?: boolean }
export interface ChatConversation {
  id: string;
  status: "open" | "pending" | "closed";
  topic: string | null;
  rating: number | null;
  assigned_name: string;
  assigned_title: string | null;
  staff_typing: boolean;
}
export interface ChatState { conversation: ChatConversation | null; messages: ChatMsg[] }
export interface ChatConfig { enabled: boolean; online: boolean; greeting: string | null }
export interface ChatProfile { full_name: string; email: string; phone: string }

const TOKEN_KEY = "wt_chat_token";
const PROFILE_KEY = "wt_chat_profile";
let memoryToken = "";

/** Random secret that identifies this browser's chat. Only its hash is stored in the database. */
export function guestToken(): string {
  const make = () => {
    const a = new Uint8Array(24);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  };
  try {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t || t.length < 16) {
      t = make();
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  } catch {
    return (memoryToken ||= make());
  }
}

export function hasChatHistory(): boolean {
  try { return !!localStorage.getItem(TOKEN_KEY) && localStorage.getItem("wt_chat_seen") === "1"; } catch { return false; }
}
export function markChatStarted() {
  try { localStorage.setItem("wt_chat_seen", "1"); } catch { /* storage unavailable */ }
}

export function loadProfile(): ChatProfile {
  try {
    const v = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}");
    return { full_name: String(v.full_name ?? ""), email: String(v.email ?? ""), phone: String(v.phone ?? "") };
  } catch {
    return { full_name: "", email: "", phone: "" };
  }
}
export function saveProfile(p: ChatProfile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* storage unavailable */ }
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(friendlyError(error));
  return data as T;
}

export const chatConfig = () => rpc<ChatConfig>("chat_public_config");
export const chatGet = () => rpc<ChatState>("chat_guest_get", { p_token: guestToken() });
export const chatSend = (body: string) => rpc<ChatMsg>("chat_guest_send", { p_token: guestToken(), p_body: body });
export const chatTyping = () => rpc<void>("chat_guest_typing", { p_token: guestToken() });
export const chatEnd = (rating?: number, note?: string) =>
  rpc<void>("chat_guest_end", { p_token: guestToken(), p_rating: rating ?? null, p_note: note ?? null });
export const chatStart = (p: ChatProfile & { topic?: string; message: string; consent: boolean }) =>
  rpc<{ id: string; existing: boolean }>("chat_start", {
    p: { token: guestToken(), ...p, page: window.location.pathname.slice(0, 200) },
  });
