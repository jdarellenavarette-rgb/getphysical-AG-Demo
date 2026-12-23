import { create } from "zustand";
import type { SodiaPostRow } from "sodia-core";
import * as feed from "../services/feedService";
import { useEcosystemStore } from "./ecosystemStore";
import * as SecureStore from "../lib/secureStorage";

const HIDDEN_KEY = "sodia.hiddenPosts";
const saveHidden = (ids: Readonly<Record<string, boolean>>) =>
  void SecureStore.setItemAsync(HIDDEN_KEY, JSON.stringify(Object.keys(ids))).catch(() => undefined);

/** A comment on a feed post. */
export type FeedComment = feed.PostComment;

type Stamp = SodiaPostRow["stamp"];

interface FeedState {
  /** Members' posts, newest first, as the account holds them. */
  posts: readonly SodiaPostRow[];
  likedPostIds: Readonly<Record<string, boolean>>;
  joinedChallengeIds: Readonly<Record<string, boolean>>;
  followedUserIds: Readonly<Record<string, boolean>>;
  commentsByPost: Readonly<Record<string, readonly FeedComment[]>>;
  sync: "idle" | "loading" | "live" | "error";
  /** Why the last post, like, follow or comment did not go through. */
  lastError: string | null;
  clearError: () => void;
  refresh: () => Promise<void>;
  /** Shares a post: shown at once, saved to the account, and taken back if that fails. */
  addPost: (
    content: string,
    facilityId?: string,
    stamp?: Stamp,
    media?: { uri: string; kind: "photo" | "video" } | null,
  ) => Promise<boolean>;
  deletePost: (postId: string) => Promise<void>;
  /** Changes the caption of your own post; resolves false (with the reason in lastError) if it fails. */
  editPost: (postId: string, content: string) => Promise<boolean>;
  /** Posts hidden from this person's feed on this device ("Hide post"). */
  hiddenPostIds: Readonly<Record<string, boolean>>;
  hidePost: (postId: string) => void;
  unhidePost: (postId: string) => void;
  toggleLike: (postId: string) => void;
  toggleChallenge: (challengeId: string) => void;
  toggleFollow: (userId: string) => void;
  loadComments: (postId: string) => Promise<void>;
  addComment: (postId: string, text: string) => Promise<boolean>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
  /** Clears everything (sign-out, or switching account). */
  resetFeed: () => void;
}

const bump = (posts: readonly SodiaPostRow[], postId: string, field: "likes_count" | "comments_count", by: number) =>
  posts.map((p) => (p.id === postId ? { ...p, [field]: Math.max(0, (p[field] ?? 0) + by) } : p));

/**
 * Members' posts and what people do with them: likes, follows and comments,
 * saved to the account. Each change shows at once; one that fails is undone
 * and the reason shown. Challenge sign-ups stay on the phone for now.
 */
export const useFeedStore = create<FeedState>((set, get) => ({
  posts: [],
  likedPostIds: {},
  joinedChallengeIds: {},
  followedUserIds: {},
  commentsByPost: {},
  hiddenPostIds: {},
  sync: "idle",
  lastError: null,

  clearError: () => set({ lastError: null }),

  refresh: async () => {
    set((state) => ({ sync: state.sync === "live" ? "live" : "loading" }));
    const hidden = await SecureStore.getItemAsync(HIDDEN_KEY).catch(() => null);
    if (hidden) set({ hiddenPostIds: Object.fromEntries((JSON.parse(hidden) as string[]).map((id) => [id, true])) });
    const result = await feed.loadFeed();
    if (!result.ok) {
      set({ sync: result.reason === "signed_out" ? "idle" : "error" });
      return;
    }
    // A post still on its way stays on top.
    const sending = get().posts.filter((p) => p.id.startsWith("local_"));
    set({ ...result.data, posts: [...sending, ...result.data.posts], sync: "live" });
  },

  addPost: async (content, facilityId, stamp, media) => {
    const { profile, facilities, currentRole } = useEcosystemStore.getState();
    const facility = facilities.find((f) => f.id === facilityId);
    const facilityTag = facility
      ? {
          id: facility.id,
          name: facility.name,
          registry: facility.registry,
          actionCTA: facility.registry === "A" ? "Drop In" : "Book Court",
          price: facility.day_pass_price_php ?? facility.court_hourly_price_php ?? 0,
        }
      : null;
    const local: SodiaPostRow = {
      id: `local_${Date.now()}`,
      user_id: profile.id,
      author_name: `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim(),
      author_avatar: profile.avatar_url,
      author_role: currentRole,
      content,
      media_url: media?.uri ?? null,
      likes_count: 0,
      comments_count: 0,
      facility_tag: facilityTag,
      stamp: stamp ?? null,
      created_at: new Date().toISOString(),
    };
    set((state) => ({ posts: [local, ...state.posts], lastError: null }));
    const stampObject = stamp && typeof stamp === "object" && !Array.isArray(stamp) ? stamp : null;
    const result = await feed.createPost({ content, facilityTag, stamp: stampObject, media: media ?? null });
    set((state) => ({
      posts: result.ok
        ? state.posts.map((p) => (p.id === local.id ? result.data : p))
        : state.posts.filter((p) => p.id !== local.id),
      lastError: result.ok ? state.lastError : `Your post wasn't shared. ${result.message}`,
    }));
    return result.ok;
  },

  deletePost: async (postId) => {
    const before = get().posts;
    const mediaUrl = before.find((p) => p.id === postId)?.media_url;
    set((state) => ({ posts: state.posts.filter((p) => p.id !== postId) }));
    const result = await feed.deletePost(postId, mediaUrl);
    if (!result.ok) set({ posts: before, lastError: `The post wasn't deleted. ${result.message}` });
  },

  editPost: async (postId, content) => {
    const before = get().posts;
    set((state) => ({ posts: state.posts.map((p) => (p.id === postId ? { ...p, content } : p)) }));
    const result = await feed.editPost(postId, content);
    if (!result.ok) set({ posts: before, lastError: `Your changes weren't saved. ${result.message}` });
    return result.ok;
  },

  hidePost: (postId) => {
    set((state) => ({ hiddenPostIds: { ...state.hiddenPostIds, [postId]: true } }));
    saveHidden(get().hiddenPostIds);
  },
  unhidePost: (postId) => {
    const { [postId]: _shown, ...rest } = get().hiddenPostIds;
    set({ hiddenPostIds: rest });
    saveHidden(rest);
  },

  toggleLike: (postId) => {
    const liked = !get().likedPostIds[postId];
    const flip = (on: boolean) =>
      set((state) => ({
        likedPostIds: { ...state.likedPostIds, [postId]: on },
        posts: bump(state.posts, postId, "likes_count", on ? 1 : -1),
      }));
    flip(liked);
    void feed.setLike(postId, liked).then((result) => {
      if (!result.ok) {
        flip(!liked);
        set({ lastError: result.message });
      }
    });
  },

  toggleChallenge: (challengeId) =>
    set((state) => ({
      joinedChallengeIds: { ...state.joinedChallengeIds, [challengeId]: !state.joinedChallengeIds[challengeId] },
    })),

  toggleFollow: (userId) => {
    const following = !get().followedUserIds[userId];
    const flip = (on: boolean) => set((state) => ({ followedUserIds: { ...state.followedUserIds, [userId]: on } }));
    flip(following);
    void feed.setFollow(userId, following).then((result) => {
      if (!result.ok) {
        flip(!following);
        set({ lastError: result.message });
      }
    });
  },

  loadComments: async (postId) => {
    const result = await feed.loadComments(postId);
    if (result.ok) set((state) => ({ commentsByPost: { ...state.commentsByPost, [postId]: result.data } }));
    else set({ lastError: result.message });
  },

  addComment: async (postId, text) => {
    const { profile } = useEcosystemStore.getState();
    const local: FeedComment = {
      id: `local_${Date.now()}`,
      userId: profile.id,
      author: `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.username || "You",
      avatar: profile.avatar_url ?? "",
      text,
      createdAt: new Date().toISOString(),
    };
    const list = (state: FeedState) => state.commentsByPost[postId] ?? [];
    set((state) => ({
      commentsByPost: { ...state.commentsByPost, [postId]: [...list(state), local] },
      posts: bump(state.posts, postId, "comments_count", 1),
      lastError: null,
    }));
    const result = await feed.addComment(postId, text);
    set((state) => ({
      commentsByPost: {
        ...state.commentsByPost,
        [postId]: result.ok
          ? list(state).map((c) => (c.id === local.id ? { ...c, ...result.data } : c))
          : list(state).filter((c) => c.id !== local.id),
      },
      posts: result.ok ? state.posts : bump(state.posts, postId, "comments_count", -1),
      lastError: result.ok ? state.lastError : `Your comment wasn't posted. ${result.message}`,
    }));
    return result.ok;
  },

  deleteComment: async (postId, commentId) => {
    const before = get().commentsByPost[postId] ?? [];
    set((state) => ({
      commentsByPost: { ...state.commentsByPost, [postId]: before.filter((c) => c.id !== commentId) },
      posts: bump(state.posts, postId, "comments_count", -1),
    }));
    const result = await feed.deleteComment(commentId);
    if (!result.ok) {
      set((state) => ({
        commentsByPost: { ...state.commentsByPost, [postId]: before },
        posts: bump(state.posts, postId, "comments_count", 1),
        lastError: result.message,
      }));
    }
  },

  resetFeed: () => {
    void SecureStore.deleteItemAsync(HIDDEN_KEY).catch(() => undefined);
    set({
      posts: [],
      likedPostIds: {},
      joinedChallengeIds: {},
      followedUserIds: {},
      commentsByPost: {},
      hiddenPostIds: {},
      sync: "idle",
      lastError: null,
    });
  },
}));
