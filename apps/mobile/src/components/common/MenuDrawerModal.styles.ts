import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", flexDirection: "row" },
  drawerContainer: { width: "82%", height: "100%", paddingHorizontal: 16, paddingTop: 48, borderRightWidth: 1 },
  header: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginBottom: 4 },
  closeBtn: { minWidth: 40, minHeight: 40, alignItems: "center", justifyContent: "center" },
  scrollContent: { paddingBottom: 40 },
  userCard: { flexDirection: "row", alignItems: "center", paddingVertical: 8, marginBottom: 12 },
  divider: { height: 1, marginVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 50 },
  rowText: { fontSize: 15, fontWeight: "600" },
  userInfo: { flex: 1, marginLeft: 12 },
  userName: { fontSize: 17, fontWeight: "700" },
  userHandle: { fontSize: 13, marginTop: 2 },
  sectionHeader: { fontSize: 10, fontWeight: "700", marginBottom: 8, marginTop: 10 },
  toolBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  toolTextWrap: { flex: 1, marginLeft: 10 },
  toolTitle: { fontSize: 12, fontWeight: "600" },
  toolDesc: { fontSize: 10, marginTop: 1 },
});
