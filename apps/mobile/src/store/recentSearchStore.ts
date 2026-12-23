import { create } from "zustand";
import { personResultSchema, type PersonResult } from "sodia-core";
import { z } from "zod";
import * as SecureStore from "../lib/secureStorage";

/** Kept on this phone only, as Instagram's recent searches are until you clear them. */
const KEY = "sodia.recentSearches";
const MAX = 12;

const recentSchema = z.union([
  z.object({ kind: z.literal("person"), person: personResultSchema }),
  z.object({ kind: z.literal("place"), id: z.string(), name: z.string(), image: z.string().nullable() }),
]);
export type RecentSearch = z.infer<typeof recentSchema>;

const idOf = (item: RecentSearch) => (item.kind === "person" ? `p:${item.person.id}` : `f:${item.id}`);
const save = (items: readonly RecentSearch[]) =>
  void SecureStore.setItemAsync(KEY, JSON.stringify(items)).catch(() => undefined);

interface RecentSearchState {
  items: readonly RecentSearch[];
  load: () => Promise<void>;
  addPerson: (person: PersonResult) => void;
  addPlace: (place: { id: string; name: string; image: string | null }) => void;
  remove: (item: RecentSearch) => void;
  clear: () => void;
}

export const useRecentSearches = create<RecentSearchState>((set, get) => {
  const add = (item: RecentSearch) => {
    const items = [item, ...get().items.filter((x) => idOf(x) !== idOf(item))].slice(0, MAX);
    set({ items });
    save(items);
  };
  return {
    items: [],
    load: async () => {
      const raw = await SecureStore.getItemAsync(KEY).catch(() => null);
      if (!raw) return;
      try {
        const parsed = z.array(recentSchema).safeParse(JSON.parse(raw));
        if (parsed.success) set({ items: parsed.data.slice(0, MAX) });
      } catch {
        // A damaged list is simply forgotten.
      }
    },
    addPerson: (person) => add({ kind: "person", person }),
    addPlace: (place) => add({ kind: "place", ...place }),
    remove: (item) => {
      const items = get().items.filter((x) => idOf(x) !== idOf(item));
      set({ items });
      save(items);
    },
    clear: () => {
      set({ items: [] });
      void SecureStore.deleteItemAsync(KEY).catch(() => undefined);
    },
  };
});

export { idOf as recentSearchId };
