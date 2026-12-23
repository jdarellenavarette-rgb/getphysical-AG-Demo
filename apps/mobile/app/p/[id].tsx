import { useEffect } from "react";
import { useLocalSearchParams } from "expo-router";
import App from "../../src/App";
import { AuthGate } from "../../src/components/auth/AuthGate";
import { usePostScreens } from "../../src/store/postScreensStore";

/** A shared post link (https://app.getphysical.fitness/p/<id>) opens the app with that post on top. */
export default function PostLink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useEffect(() => {
    if (typeof id === "string" && id) usePostScreens.getState().openPost(id);
  }, [id]);
  return (
    <AuthGate>
      <App />
    </AuthGate>
  );
}
