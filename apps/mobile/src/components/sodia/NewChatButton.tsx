import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import { ArrowLeft, PenSquare, Search, Store } from "lucide-react-native";
import { peopleSearchReady, type ChatSuggestion } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { Modal } from "../common/Modal";
import { Avatar } from "../common/Avatar";
import { searchPeople } from "../../services/peopleService";
import { loadChatSuggestions, openBusinessChat } from "../../services/startChatService";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import type { DMThread } from "./InboxView";

type Row =
  | { key: string; kind: "header"; title: string }
  | { key: string; kind: "PERSON" | "BUSINESS"; id: string; name: string; subtitle: string; avatar: string };

const toRow = (s: ChatSuggestion): Row => ({
  key: `${s.kind}:${s.id}`,
  kind: s.kind,
  id: s.id,
  name: s.name,
  subtitle: s.kind === "BUSINESS" ? "Your business" : s.username ? `@${s.username}` : "",
  avatar: s.avatar_url ?? "",
});

/** "New message": suggests people you follow and your businesses, and finds anyone by name or @username. */
export function NewChatButton({ onSelectThread }: { onSelectThread: (thread: DMThread) => void }) {
  const { colors } = useThemeStore();
  const insets = useSafeAreaInsets();
  const requireAccount = useRequireAccount();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<ChatSuggestion[] | null>(null);
  const [people, setPeople] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searching = peopleSearchReady(query);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setError(null);
    void loadChatSuggestions().then((result) => (result.ok ? setSuggestions(result.data) : setError(result.message)));
  }, [open]);

  useEffect(() => {
    if (!open || !searching) return setPeople(null);
    let cancelled = false;
    const timer = setTimeout(() => {
      void searchPeople(query).then((result) => {
        if (cancelled) return;
        if (!result.ok) return setError(result.message);
        setError(null);
        setPeople(
          result.data.map((p) =>
            toRow({ kind: "PERSON", id: p.id, name: p.name, username: p.username, avatar_url: p.avatar_url }),
          ),
        );
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, searching]);

  const q = query.trim().toLowerCase();
  const businesses = (suggestions ?? [])
    .filter((s) => s.kind === "BUSINESS" && (!q || s.name.toLowerCase().includes(q)))
    .map(toRow);
  const personRows = searching ? (people ?? []) : (suggestions ?? []).filter((s) => s.kind === "PERSON").map(toRow);
  const rows: Row[] = [
    ...(personRows.length
      ? [{ key: "h-people", kind: "header" as const, title: searching ? "People" : "Suggested" }]
      : []),
    ...personRows,
    ...(businesses.length ? [{ key: "h-biz", kind: "header" as const, title: "Your businesses" }] : []),
    ...businesses,
  ];
  const loading = suggestions === null || (searching && people === null);

  const choose = async (row: Extract<Row, { kind: "PERSON" | "BUSINESS" }>) => {
    const store = useCrmMessagingStore.getState();
    let thread: DMThread | null = null;
    if (row.kind === "PERSON") {
      thread = await store.openDirectThread({ userId: row.id, name: row.name, avatar: row.avatar });
      if (!thread) return setError(useCrmMessagingStore.getState().lastError ?? "Please retry.");
    } else {
      const opened = await openBusinessChat(row.id);
      if (!opened.ok) return setError(opened.message);
      const empty = { lastMessage: "", timeAgo: "", unreadCount: 0, badgeText: "FACILITY" };
      thread = store.ensureThread({ id: opened.data, name: row.name, avatar: row.avatar, type: "facility", ...empty });
    }
    setOpen(false);
    onSelectThread(thread);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => requireAccount("send messages") && setOpen(true)}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="New message"
      >
        <PenSquare size={22} color={colors.textPrimary} strokeWidth={1.75} />
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={[styles.screen, { backgroundColor: colors.bgScreen, paddingTop: insets.top + 6 }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setOpen(false)} style={styles.button} accessibilityLabel="Back">
              <ArrowLeft size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.textPrimary }]}>New message</Text>
          </View>
          <View style={[styles.search, { backgroundColor: colors.bgInput }]}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search people and your businesses"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.textPrimary }]}
              autoFocus
              autoCapitalize="none"
              accessibilityLabel="Search people and businesses"
            />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {rows.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {loading
                ? "Looking…"
                : searching
                  ? `Nobody found for "${query.trim()}".`
                  : "Search for someone by name or @username. People you follow and your businesses show here."}
            </Text>
          ) : (
            <FlashList
              data={rows}
              keyExtractor={(row) => row.key}
              getItemType={(row) => (row.kind === "header" ? "header" : "row")}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) =>
                item.kind === "header" ? (
                  <Text style={[styles.section, { color: colors.textSecondary }]}>{item.title}</Text>
                ) : (
                  <TouchableOpacity
                    onPress={() => void choose(item)}
                    style={styles.row}
                    accessibilityRole="button"
                    accessibilityLabel={`Message ${item.name}`}
                  >
                    <Avatar uri={item.avatar} name={item.name} size={44} />
                    <View style={styles.meta}>
                      <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    {item.kind === "BUSINESS" ? <Store size={18} color={colors.textMuted} /> : null}
                  </TouchableOpacity>
                )
              }
            />
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 6 },
  title: { fontSize: 18, fontWeight: "700" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 42,
  },
  input: { flex: 1, fontSize: 15 },
  error: { color: "#D0007A", fontSize: 13, marginHorizontal: 16, marginBottom: 6 },
  empty: { fontSize: 14, lineHeight: 20, textAlign: "center", padding: 32 },
  section: { fontSize: 13, fontWeight: "600", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  meta: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600" },
  subtitle: { fontSize: 13, marginTop: 1 },
});
