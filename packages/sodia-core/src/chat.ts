/** Attachments and links in chats between members. */

export type AttachmentKind = "PHOTO" | "VIDEO" | "FILE";

export interface MessageAttachment {
  kind: AttachmentKind;
  /** Where the file is in the private message-media bucket: `<chat>/<sender>/<file>`. */
  path: string;
  name: string;
  size: number | null;
  mime: string | null;
}

/** The storage bucket's own limit. */
export const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;

/** Disappearing-message timers a chat can have, in seconds; null is off. */
export const DISAPPEAR_OPTIONS: readonly { seconds: number | null; label: string }[] = [
  { seconds: null, label: "Off" },
  { seconds: 86400, label: "24 hours" },
  { seconds: 604800, label: "7 days" },
];

export function attachmentKindOf(mime: string | null | undefined): AttachmentKind {
  if (mime?.startsWith("image/")) return "PHOTO";
  if (mime?.startsWith("video/")) return "VIDEO";
  return "FILE";
}

/** "2.4 MB", "830 KB". */
export function fileSizeLabel(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** What a message shows in the chat list when it is only an attachment. */
export function attachmentPreview(kind: AttachmentKind | null | undefined): string {
  return kind === "PHOTO" ? "📷 Photo" : kind === "VIDEO" ? "🎬 Video" : kind === "FILE" ? "📎 File" : "";
}

/** A file name safe for a storage path: letters, digits, dot, dash and underscore, at most 80 characters. */
export function safeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "file").slice(-80);
}

const LINK = /\b(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+\.[^\s<>"']+)/gi;

/** Splits text into plain parts and links, so links can be tapped. A trailing ".,)!?" is not part of a link. */
export function splitLinks(text: string): { text: string; url?: string }[] {
  const parts: { text: string; url?: string }[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    let raw = match[0];
    const trail = raw.match(/[.,)!?;:]+$/)?.[0] ?? "";
    raw = raw.slice(0, raw.length - trail.length);
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: raw, url: raw.startsWith("http") ? raw : `https://${raw}` });
    last = start + raw.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
