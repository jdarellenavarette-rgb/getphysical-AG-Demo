import { StyleSheet } from "react-native";
import { satin } from "../../theme/brand";

export const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { paddingBottom: 110, paddingTop: 10 },
  storiesTray: { flexGrow: 0, borderBottomWidth: 1 },
  storiesContainer: { paddingHorizontal: 16, gap: 14, paddingBottom: 14 },
  storyItem: { alignItems: "center", width: 68 },
  storyRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  storyRingActive: { borderWidth: 0, padding: 3 },
  storyAvatar: { width: "100%", height: "100%", borderRadius: 28 },
  storyAddBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    ...satin,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  storyLabel: { fontSize: 11, fontWeight: "600", marginTop: 5, textAlign: "center" },
  feedList: { gap: 18, marginTop: 12 },
  notice: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16 },
  noticeText: { fontSize: 12 },
});
