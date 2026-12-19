import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as Crypto from "expo-crypto";
import { MAX_ATTACHMENT_BYTES, attachmentKindOf, safeFileName, type AttachmentKind } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import type { ServiceResult } from "./serviceResult";

/** Photos, videos and files sent in chats between members: private, readable only by the people in the chat. */
const BUCKET = "message-media";

export interface PickedFile {
  uri: string;
  name: string;
  mime: string;
  size: number | null;
  kind: AttachmentKind;
}

export type PickResult = { ok: true; file: PickedFile | null } | { ok: false; message: string };

const tooBig = (size: number | null | undefined) => (size ?? 0) > MAX_ATTACHMENT_BYTES;
const TOO_BIG = "That's over 50 MB, the most a chat can carry.";

function fromAsset(asset: ImagePicker.ImagePickerAsset): PickResult {
  if (tooBig(asset.fileSize)) return { ok: false, message: TOO_BIG };
  const video = asset.type === "video";
  const mime = asset.mimeType ?? (video ? "video/mp4" : "image/jpeg");
  const name = asset.fileName ?? `${video ? "video" : "photo"}-${Date.now()}.${mime.split("/")[1] ?? "jpg"}`;
  return { ok: true, file: { uri: asset.uri, name, mime, size: asset.fileSize ?? null, kind: attachmentKindOf(mime) } };
}

export async function pickFromCamera(): Promise<PickResult> {
  try {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      return {
        ok: false,
        message: "Camera access is off. Allow it in your phone's settings to take photos and videos.",
      };
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images", "videos"],
      quality: 0.8,
      videoMaxDuration: 120,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    return asset ? fromAsset(asset) : { ok: true, file: null };
  } catch {
    return { ok: false, message: "The camera could not be opened on this device. Try your library." };
  }
}

export async function pickFromLibrary(): Promise<PickResult> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images", "videos"], quality: 0.8 });
    const asset = result.canceled ? undefined : result.assets[0];
    return asset ? fromAsset(asset) : { ok: true, file: null };
  } catch {
    return {
      ok: false,
      message: "Your photo library could not be opened. Check photo access in your phone's settings.",
    };
  }
}

export async function pickDocument(): Promise<PickResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return { ok: true, file: null };
    if (tooBig(asset.size)) return { ok: false, message: TOO_BIG };
    const mime = asset.mimeType ?? "application/octet-stream";
    return {
      ok: true,
      file: { uri: asset.uri, name: asset.name, mime, size: asset.size ?? null, kind: attachmentKindOf(mime) },
    };
  } catch {
    return { ok: false, message: "Your files could not be opened. Please retry." };
  }
}

/** Uploads into this chat's folder under the sender's own name; returns where it was stored. */
export async function uploadAttachment(threadId: string, file: PickedFile): Promise<ServiceResult<string>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return { ok: false, reason: "signed_out", message: "Sign in to send attachments." };
  try {
    const blob = await (await fetch(file.uri)).blob();
    if (tooBig(blob.size)) return { ok: false, reason: "error", message: TOO_BIG };
    const path = `${threadId}/${userId}/${Crypto.randomUUID()}-${safeFileName(file.name)}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, await blob.arrayBuffer(), { contentType: file.mime, upsert: false });
    if (error) return { ok: false, reason: "error", message: "The attachment couldn't be uploaded. Please retry." };
    return { ok: true, data: path };
  } catch {
    return {
      ok: false,
      reason: "offline",
      message: "The attachment couldn't be uploaded. Check your connection and retry.",
    };
  }
}

export async function removeAttachment(path: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase)
    await supabase.storage
      .from(BUCKET)
      .remove([path])
      .then(
        () => undefined,
        () => undefined,
      );
}

const signed = new Map<string, { url: string; until: number }>();

/** A link to open an attachment, valid for an hour; only people in the chat get one. */
export async function attachmentUrl(path: string): Promise<string | null> {
  const cached = signed.get(path);
  if (cached && cached.until > Date.now()) return cached.url;
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  signed.set(path, { url: data.signedUrl, until: Date.now() + 55 * 60_000 });
  return data.signedUrl;
}

/**
 * Deletes the files of the member's own disappearing messages that have expired, then clears the list.
 * Run after sign-in; a file that can't be removed now is tried again next time.
 */
export async function cleanUpExpiredMessageFiles(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return;
  const { data, error } = await supabase.rpc("my_message_files_to_remove");
  if (error || !data || data.length === 0) return;
  const paths = data.map((row) => row.path);
  const { error: removeError } = await supabase.storage.from(BUCKET).remove(paths);
  if (!removeError) await supabase.rpc("forget_message_files", { p_paths: paths });
}
