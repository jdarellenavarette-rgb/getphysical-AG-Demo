import React from "react";
import { usePostScreens } from "../../store/postScreensStore";
import { SavedPostsModal } from "./SavedPostsModal";
import { PostModal } from "./PostModal";

/** Shows the Saved screen and posts opened from a shared link; comments open over the app. */
export function PostScreensHost({ onOpenComments }: { onOpenComments: (postId: string) => void }) {
  const { savedOpen, linkPostId, close } = usePostScreens();
  const openComments = (postId: string) => {
    close();
    onOpenComments(postId);
  };
  return (
    <>
      <SavedPostsModal visible={savedOpen} onClose={close} onOpenComments={openComments} />
      <PostModal postId={linkPostId} onClose={close} onOpenComments={openComments} />
    </>
  );
}
