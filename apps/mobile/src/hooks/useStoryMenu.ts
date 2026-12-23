import { Linking, Platform, Share } from "react-native";
import type { StoryItem } from "../lib/stories";
import type { MenuAction } from "../components/safety/ActionMenu";
import { BellOff, Download, Image as ImageIcon, Trash2 } from "../theme/icons";
import { showAlert } from "../lib/alerts";
import { showToast } from "../lib/toast";
import { useFeedStore } from "../store/feedStore";
import { useStoriesStore } from "../store/storiesStore";
import { useStorySocial } from "../store/storySocialStore";
import type { useSafetyActions } from "./useSafetyActions";

/**
 * The ⋯ menu of a story. Yours: delete, save the photo, share it as a post. Someone else's: mute
 * their stories, report, block.
 */
export function useStoryMenu(safety: ReturnType<typeof useSafetyActions>, onLastGone: () => void) {
  const deleteStory = useStoriesStore((state) => state.deleteStory);
  const { muted, setMuted } = useStorySocial();

  return (story: StoryItem, isOwn: boolean, isOnlyOne: boolean): MenuAction[] => {
    if (isOwn) {
      return [
        {
          label: "Save photo",
          Icon: Download,
          onPress: () =>
            Platform.OS === "web"
              ? void Linking.openURL(story.mediaUrl)
              : void Share.share({ url: story.mediaUrl, message: story.caption || undefined }),
        },
        {
          label: "Share as post",
          Icon: ImageIcon,
          onPress: () =>
            void useFeedStore
              .getState()
              .addPost(story.caption, undefined, undefined, { uri: story.mediaUrl, kind: "photo" })
              .then((ok) =>
                ok
                  ? showToast("Shared to your feed")
                  : showAlert("Not shared", useFeedStore.getState().lastError ?? "Please retry."),
              ),
        },
        {
          label: "Delete",
          Icon: Trash2,
          danger: true,
          onPress: () =>
            showAlert("Delete this story?", "It's removed for everyone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  if (isOnlyOne) onLastGone();
                  void deleteStory(story.id);
                },
              },
            ]),
        },
      ];
    }
    const author = story.authorId;
    if (!author) return [];
    const isMuted = !!muted[author];
    const first = story.name.split(" ")[0] ?? story.name;
    return [
      {
        label: isMuted ? `Unmute ${first}'s stories` : `Mute ${first}'s stories`,
        Icon: BellOff,
        onPress: () => {
          setMuted(author, !isMuted);
          showToast(isMuted ? `${first}'s stories unmuted` : `You won't see ${first}'s stories first`);
        },
      },
      ...safety.actionsFor("STORY", story.id, { id: author, name: story.name, avatar: story.avatar }, onLastGone),
    ];
  };
}
