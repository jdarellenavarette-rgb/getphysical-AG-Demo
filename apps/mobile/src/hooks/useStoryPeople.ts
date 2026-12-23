import { useEffect, useMemo, useState } from "react";
import type { StoryItem } from "../lib/stories";
import { isStoryUp, useStoriesStore } from "../store/storiesStore";
import { useStorySocial } from "../store/storySocialStore";

/**
 * Which person's stories are showing, and moving on to the next or previous person, as in every
 * stories viewer. Each open starts on the tapped story's person.
 */
export function useStoryPeople(visible: boolean, initialStoryId: string | null, myId: string) {
  const allStories = useStoriesStore((state) => state.stories);
  const [openedId, setOpenedId] = useState(initialStoryId);

  useEffect(() => {
    if (visible) setOpenedId(initialStoryId);
  }, [visible, initialStoryId]);

  const up = useMemo(() => allStories.filter(isStoryUp), [allStories]);
  const muted = useStorySocial((state) => state.muted);
  const opened = up.find((story) => story.id === openedId) ?? up[0];
  // Stories play on from person to person, past anyone you muted (unless you opened theirs).
  const people = useMemo(
    () => [...new Set(up.map((story) => story.userId))].filter((id) => id === opened?.userId || !muted[id]),
    [up, muted, opened?.userId],
  );

  // That person's stories still up, oldest first.
  const stories = useMemo<StoryItem[]>(
    () =>
      opened
        ? up
            .filter((story) => story.userId === opened.userId)
            .map((story) => ({
              id: story.id,
              shortName: story.name.split(" ")[0] ?? story.name,
              name: story.name,
              authorId: story.userId === myId ? undefined : story.userId,
              avatar: story.avatar,
              mediaUrl: story.mediaUrl,
              caption: story.caption,
              captionStyle: story.captionStyle,
              createdAt: story.createdAt,
            }))
        : [],
    [up, opened, myId],
  );

  /** Moves to the next (1) or previous (-1) person; false when there is none. */
  const jumpPerson = (direction: 1 | -1): boolean => {
    const next = people[people.indexOf(opened?.userId ?? "") + direction];
    const first = next ? up.find((story) => story.userId === next) : undefined;
    if (!first) return false;
    setOpenedId(first.id);
    return true;
  };

  return { stories, openedId: opened?.id ?? null, jumpPerson };
}
