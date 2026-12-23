import { useState } from "react";
import type { SodiaPostRow } from "sodia-core";
import { Copy, EyeOff, Pencil, Send, Trash2, UserMinus, UserPlus } from "../theme/icons";
import type { MenuAction } from "../components/safety/ActionMenu";
import { useFeedStore } from "../store/feedStore";
import { useSafetyActions } from "./useSafetyActions";
import { useRequireAccount } from "./useRequireAccount";
import { copyText } from "../lib/clipboard";
import { showAlert } from "../lib/alerts";
import { haptics } from "../lib/haptics";

/**
 * The ⋯ menu on a post, as in Meta's apps. Your own post: edit the caption, share, copy the text or
 * delete it. Someone else's: share, copy, follow or unfollow them, hide the post, report or block.
 */
export function usePostMenu(post: SodiaPostRow, isOwn: boolean, onDelete: (id: string) => void, onShare: () => void) {
  const safety = useSafetyActions("feed");
  const requireAccount = useRequireAccount();
  const { followedUserIds, toggleFollow, hidePost, unhidePost } = useFeedStore();
  const [editing, setEditing] = useState(false);
  const name = post.author_name || "this person";

  const shared: MenuAction[] = [
    { label: "Share", Icon: Send, onPress: onShare },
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
