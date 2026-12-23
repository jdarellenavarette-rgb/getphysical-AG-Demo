import { create } from "zustand";
import * as comments from "../services/commentService";
import { useEcosystemStore } from "./ecosystemStore";
import { useFeedStore } from "./feedStore";

export type FeedComment = comments.PostComment;

interface CommentsState {
  commentsByPost: Readonly<Record<string, readonly FeedComment[]>>;
  /** Why the last comment, reply or like did not go through. */
  lastError: string | null;
  loadComments: (postId: string) => Promise<void>;
  /** Posts a comment, or a reply when parentId is given; shown at once, taken back if it fails. */
  addComment: (postId: string, text: string, parentId?: string | null) => Promise<boolean>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
  toggleCommentLike: (postId: string, commentId: string) => void;
  reset: () => void;
}

/** Keeps the post's comment count in the feed in step. */
const bumpCount = (postId: string, by: number) =>
  useFeedStore.setState((state) => ({
    posts: state.posts.map((p) =>
      p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count ?? 0) + by) } : p,
    ),
  }));

/** Comments on posts, with replies and likes: each change shows at once and is undone if it fails. */
export const useCommentsStore = create<CommentsState>((set, get) => {
  const list = (postId: string) => get().commentsByPost[postId] ?? [];
  const put = (postId: string, next: readonly FeedComment[]) =>
    set((state) => ({ commentsByPost: { ...state.commentsByPost, [postId]: next } }));

  return {
    commentsByPost: {},
    lastError: null,

    loadComments: async (postId) => {
      const result = await comments.loadComments(postId);
      if (result.ok) put(postId, result.data);
      else set({ lastError: result.message });
    },

    addComment: async (postId, text, parentId = null) => {
      const { profile } = useEcosystemStore.getState();
      const local: FeedComment = {
        id: `local_${Date.now()}`,
        userId: profile.id,
        author: `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.username || "You",
        avatar: profile.avatar_url ?? "",
        text,
        createdAt: new Date().toISOString(),
        parentId,
        likes: 0,
        likedByMe: false,
      };
      put(postId, [...list(postId), local]);
      bumpCount(postId, 1);
      set({ lastError: null });
      const result = await comments.addComment(postId, text, parentId);
      if (result.ok)
        put(
          postId,
          list(postId).map((c) => (c.id === local.id ? { ...c, ...result.data } : c)),
        );
      else {
        put(
          postId,
          list(postId).filter((c) => c.id !== local.id),
        );
        bumpCount(postId, -1);
        set({ lastError: `Your comment wasn't posted. ${result.message}` });
      }
      return result.ok;
    },

    deleteComment: async (postId, commentId) => {
      const before = list(postId);
      // A comment's replies go with it.
      const gone = before.filter((c) => c.id === commentId || c.parentId === commentId).length;
      put(
        postId,
        before.filter((c) => c.id !== commentId && c.parentId !== commentId),
      );
      bumpCount(postId, -gone);
      const result = await comments.deleteComment(commentId);
      if (!result.ok) {
        put(postId, before);
        bumpCount(postId, gone);
        set({ lastError: result.message });
      }
    },

    toggleCommentLike: (postId, commentId) => {
      const target = list(postId).find((c) => c.id === commentId);
      if (!target) return;
      const liked = !target.likedByMe;
      const flip = (on: boolean) =>
        put(
          postId,
          list(postId).map((c) =>
            c.id === commentId ? { ...c, likedByMe: on, likes: Math.max(0, c.likes + (on ? 1 : -1)) } : c,
          ),
        );
      flip(liked);
      void comments.setCommentLike(commentId, liked).then((result) => {
        if (!result.ok) {
          flip(!liked);
          set({ lastError: result.message });
        }
      });
    },

    reset: () => set({ commentsByPost: {}, lastError: null }),
  };
});
