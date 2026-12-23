/** One story in the tray and viewer. The tray and the viewer read the same list. */
export interface StoryItem {
  id: string;
  /** Short label under the tray bubble. */
  shortName: string;
  /** Full name, shown on the reply's conversation. */
  name: string;
  /** Who posted it; replies go to a direct conversation with them. Absent on your own story. */
  authorId?: string;
  avatar: string;
  mediaUrl: string;
  caption: string;
  /** BOTTOM: a caption under the photo; CENTER: large text across it. */
  captionStyle?: "BOTTOM" | "CENTER";
  createdAt: string;
  locationTag?: { id: string; name: string };
}

export const OWN_STORY_ID = "story_own";
