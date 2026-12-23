import { useCallback, useState } from "react";
import { Linking } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { showAlert } from "../lib/alerts";

export interface PostMedia {
  uri: string;
  kind: "photo" | "video";
  /** Video length in seconds, when the picker reports it. */
  durationSeconds: number | null;
}

/** Tells the user why nothing was attached; never substitutes placeholder media. */
function explainFailure(title: string, message: string, offerSettings: boolean) {
  showAlert(
    title,
    message,
    offerSettings
      ? [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => void Linking.openSettings() },
        ]
      : undefined,
  );
}

function toMedia(asset: ImagePicker.ImagePickerAsset): PostMedia {
  return {
    uri: asset.uri,
    kind: asset.type === "video" ? "video" : "photo",
    durationSeconds: asset.duration ? Math.round(asset.duration / 1000) : null,
  };
}

/** Camera / library attachment for the composer, with permission handling. */
export function usePostMedia() {
  const [media, setMedia] = useState<PostMedia | null>(null);
  // Photos after the first, for a post you swipe through (up to 10 in all).
  const [morePhotos, setMorePhotos] = useState<string[]>([]);

  const capture = useCallback(async (mediaTypes: ImagePicker.MediaType[]) => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        explainFailure("Camera access is off", "Allow camera access to take photos and videos.", true);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes, quality: 0.8 });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset) {
        setMedia(toMedia(asset));
        setMorePhotos([]);
      }
    } catch {
      explainFailure("Camera unavailable", "The camera could not be opened on this device. Try your library.", false);
    }
  }, []);

  const takePhoto = useCallback(() => capture(["images"]), [capture]);
  const recordVideo = useCallback(() => capture(["videos"]), [capture]);

  const pickFromLibrary = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        quality: 0.8,
        allowsMultipleSelection: true,
        selectionLimit: 10,
      });
      const picked = result.canceled ? [] : result.assets.map(toMedia);
      const first = picked[0];
      if (!first) return;
      setMedia(first);
      // A video goes alone; several photos make one post you swipe through.
      setMorePhotos(
        first.kind === "photo"
          ? picked
              .slice(1)
              .filter((m) => m.kind === "photo")
              .map((m) => m.uri)
          : [],
      );
    } catch {
      explainFailure("Library unavailable", "Your photo library could not be opened. Check photo access.", true);
    }
  }, []);

  const clear = useCallback(() => {
    setMedia(null);
    setMorePhotos([]);
  }, []);

  return { media, morePhotos, takePhoto, recordVideo, pickFromLibrary, clear };
}

export function formatClipDuration(seconds: number | null): string {
  if (seconds === null) return "";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
