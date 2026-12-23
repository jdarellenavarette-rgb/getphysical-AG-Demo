import { useState } from "react";
import { Share } from "react-native";
import type { SodiaPostRow } from "sodia-core";
import {
  Bookmark,
  Copy,
  EyeOff,
  Link2,
  MessageCircle,
  MessageCircleOff,
  Pencil,
  Send,
  Trash2,
  UserMinus,
  UserPlus,
} from "../theme/icons";
import type { MenuAction } from "../components/safety/ActionMenu";
import { useFeedStore } from "../store/feedStore";
import { useSafetyActions } from "./useSafetyActions";
import { useRequireAccount } from "./useRequireAccount";
import { copyText } from "../lib/clipboard";
import { postLink } from "../lib/appLinks";
import { useSavedStore } from "../store/savedStore";
import { showAlert } from "../lib/alerts";
import { haptics } from "../lib/haptics";

/**
 * The ⋯ menu on a post, as in Meta's apps. Your own post: edit the caption, share, copy the text or
 * delete it. Someone else's: share, copy, follow or unfollow them, hide the post, report or block.
 */
export function usePostMenu(post: SodiaPostRow, isOwn: boolean, onDelete: (id: string) => void, onShare: () => void) {
  const safety = useSafetyActions("feed");
  const requireAccount = useRequireAccount();
  const { followedUserIds, toggleFollow, hidePost, unhidePost, setCommentsOff } = useFeedStore();
  const savedIds = useSavedStore((state) => state.ids);
  const toggleSaved = useSavedStore((state) => state.toggle);
  const isSaved = savedIds.includes(post.id);
  const [editing, setEditing] = useState(false);
  const name = post.author_name || "this person";

  const shared: MenuAction[] = [
    {
      label: isSaved ? "Remove from saved" : "Save post",
      Icon: Bookmark,
      onPress: () => requireAccount("save posts") && toggleSaved(post.id),
    },
    { label: "Share", Icon: Send, onPress: onShare },
    {
      label: "Copy link",
      Icon: Link2,
      onPress: () =>
        void copyText(postLink(post.id)).then((r) => r === "copied" && showAlert("Link copied", postLink(post.id))),
    },
    ...(post.content
      ? [
          {
            label: "Copy text",
            Icon: Copy,
            onPress: () =>
              void copyText(post.content).then(
                (r) => r === "copied" && showAlert("Copied", "The post's text is copied."),
              ),
          },
        ]
      : []),
  ];

  const actions = (): MenuAction[] => {
    if (isOwn) {
      return [
        { label: "Edit caption", Icon: Pencil, onPress: () => setEditing(true) },
        ...shared,
        post.comments_off
          ? { label: "Turn on commenting", Icon: MessageCircle, onPress: () => void setCommentsOff(post.id, false) }
          : { label: "Turn off commenting", Icon: MessageCircleOff, onPress: () => void setCommentsOff(post.id, true) },
        {
          label: "Delete post",
          Icon: Trash2,
          danger: true,
          onPress: () =>
            showAlert("Delete this post?", "This can't be undone.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => onDelete(post.id) },
            ]),
        },
      ];
    }
    if (!post.user_id) return shared;
    const userId = post.user_id;
    const following = followedUserIds[userId] ?? false;
    return [
      ...shared,
      {
        label: following ? `Unfollow ${name}` : `Follow ${name}`,
        Icon: following ? UserMinus : UserPlus,
        onPress: () => requireAccount("follow people") && toggleFollow(userId),
      },
      {
        label: "Hide post",
        Icon: EyeOff,
        onPress: () => {
          haptics.tap();
          hidePost(post.id);
          showAlert("Post hidden", "You won't see this post in your feed.", [
            { text: "Undo", onPress: () => unhidePost(post.id) },
            { text: "OK", style: "cancel" },
          ]);
        },
      },
      ...safety.actionsFor("POST", post.id, { id: userId, name, avatar: post.author_avatar ?? undefined }),
    ];
  };

  return { actions, editing, closeEditor: () => setEditing(false) };
}

/** Opens the share sheet with the post's words and its link. */
export function sharePostLink(post: SodiaPostRow): void {
  const words = `${post.author_name || "Someone"} on GetPhysical: ${post.content ?? ""}`.trim();
  void Share.share({ message: `${words}\n${postLink(post.id)}` });
}
