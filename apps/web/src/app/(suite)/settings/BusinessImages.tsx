"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "../../../components/ui/button";
import { Notice } from "../../../components/ui/states";
import { getBrowserSupabase } from "../../../lib/supabase/browser";
import { cn } from "../../../lib/utils";
import { setBusinessImage } from "../../actions/venue";

const BUCKET = "business-media";
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

type Kind = "logo" | "cover";

interface BusinessImagesProps {
  facilityId: string;
  canEdit: boolean;
  logoUrl: string | null;
  coverUrl: string | null;
  name: string;
}

/** The business's cover photo and logo, as members see them on its page in the app, with upload and remove. */
export function BusinessImages({ facilityId, canEdit, logoUrl, coverUrl, name }: BusinessImagesProps) {
  const router = useRouter();
  const [images, setImages] = useState<Record<Kind, string | null>>({ logo: logoUrl, cover: coverUrl });
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [busy, setBusy] = useState<Kind | null>(null);
  const [, startTransition] = useTransition();
  const inputs = { logo: useRef<HTMLInputElement>(null), cover: useRef<HTMLInputElement>(null) };

  const pathOf = (url: string | null) => {
    const marker = `/object/public/${BUCKET}/`;
    const at = url?.indexOf(marker) ?? -1;
    return url && at >= 0 ? decodeURIComponent(url.slice(at + marker.length)) : null;
  };

  const save = (kind: Kind, url: string | null, previous: string | null) =>
    startTransition(async () => {
      const result = await setBusinessImage(kind, url);
      setBusy(null);
      if (result.status !== "success") {
        setMessage({ tone: "danger", text: result.message ?? "That didn't save." });
        return;
      }
      setImages((current) => ({ ...current, [kind]: url }));
      setMessage({ tone: "success", text: result.message ?? "Saved." });
      const old = pathOf(previous);
      if (old) void getBrowserSupabase().storage.from(BUCKET).remove([old]);
      router.refresh();
    });

  const upload = async (kind: Kind, file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    if (!TYPES.includes(file.type))
      return setMessage({ tone: "danger", text: "Choose a JPG, PNG, WebP or HEIC image." });
    if (file.size > MAX_BYTES) return setMessage({ tone: "danger", text: "Choose an image under 10 MB." });
    setBusy(kind);
    const supabase = getBrowserSupabase();
    const extension = file.type.split("/")[1] ?? "jpg";
    const path = `${facilityId}/${kind}-${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (error) {
      setBusy(null);
      return setMessage({ tone: "danger", text: "The image couldn't be uploaded. Please retry." });
    }
    save(kind, supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, images[kind]);
  };

  const controls = (kind: Kind, label: string) =>
    canEdit && (
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputs[kind]}
          type="file"
          accept={TYPES.join(",")}
          className="sr-only"
          aria-label={`Upload ${label}`}
          onChange={(event) => void upload(kind, event.target.files?.[0])}
        />
        <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => inputs[kind].current?.click()}>
          <ImagePlus size={16} aria-hidden />{" "}
          {busy === kind ? "Uploading…" : images[kind] ? `Change ${label}` : `Add ${label}`}
        </Button>
        {images[kind] && (
          <Button variant="ghost" size="sm" disabled={busy !== null} onClick={() => save(kind, null, images[kind])}>
            <Trash2 size={16} aria-hidden /> Remove
          </Button>
        )}
      </div>
    );

  return (
    <div className="grid gap-3">
      <div className="relative">
        <div
          className={cn(
            "aspect-[3/1] w-full overflow-hidden rounded-xl border border-border bg-muted bg-cover bg-center",
            !images.cover && "flex items-center justify-center text-sm text-muted-foreground",
          )}
          style={images.cover ? { backgroundImage: `url("${images.cover}")` } : undefined}
          role="img"
          aria-label={images.cover ? `${name} cover photo` : "No cover photo yet"}
        >
          {!images.cover && "No cover photo yet"}
        </div>
        <div
          className="absolute -bottom-8 left-4 flex size-20 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-muted bg-cover bg-center text-xl font-bold"
          style={images.logo ? { backgroundImage: `url("${images.logo}")` } : undefined}
          role="img"
          aria-label={images.logo ? `${name} logo` : "No logo yet"}
        >
          {!images.logo && name.slice(0, 2).toUpperCase()}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        {controls("logo", "logo")}
        {controls("cover", "cover photo")}
      </div>
      <p className="text-sm text-muted-foreground">
        Members see these on your page in the GetPhysical app. A square logo and a wide cover (3:1) look best.
      </p>
      {message && (
        <Notice tone={message.tone} role={message.tone === "success" ? "status" : "alert"}>
          {message.text}
        </Notice>
      )}
    </div>
  );
}
