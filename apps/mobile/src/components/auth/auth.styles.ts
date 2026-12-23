import { StyleSheet } from "react-native";
import { displayFont } from "../../theme/fonts";
import { SATIN_INK, satin } from "../../theme/brand";
import { METAL_ACTIVE } from "../../theme/savedTheme";
import { darkTheme, prismTheme } from "../../theme/theme";

/** The sign-in screens are always dark, so they take the dark look's accent: pink in Classic, silver in Prism and Pearl. */
export const AUTH_ACCENT = METAL_ACTIVE ? prismTheme.accent : darkTheme.accent;

export const authStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#09090B" },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 48 },
  brand: { color: AUTH_ACCENT, fontSize: 13, fontWeight: "700" },
  // The brand leads the screen: centred, and about two thirds of the content width
  // (240 x 39 keeps the logo's own 6.15 : 1 proportions).
  logo: { width: 240, height: 39, alignSelf: "center", marginBottom: 32 },
  centered: { textAlign: "center" },
  title: { ...displayFont, color: "#FFFFFF", fontSize: 26, fontWeight: "700", marginTop: 8 },
  subtitle: { color: "#A1A1AA", fontSize: 14, marginTop: 8, lineHeight: 20 },
  field: { marginTop: 20 },
  label: { color: "#D4D4D8", fontSize: 13, fontWeight: "600", marginBottom: 6 },
  input: {
    backgroundColor: "#18181B",
    borderWidth: 1,
    borderColor: "#27272A",
    borderRadius: 12,
    color: "#FFFFFF",
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  inputError: { borderColor: "#F87171" },
  linkDisabled: { textDecorationLine: "none", color: "#52525B" },
  codeInput: { fontSize: 24, textAlign: "center", fontWeight: "600" },
  error: { color: "#F87171", fontSize: 12, marginTop: 6 },
  formError: {
    color: "#FCA5A5",
    backgroundColor: "#2A1418",
    padding: 12,
    borderRadius: 10,
    marginTop: 16,
    fontSize: 13,
  },
  button: { ...satin, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 20 },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: SATIN_INK, fontSize: 16, fontWeight: "700" },
  link: { color: "#A1A1AA", fontSize: 14, textAlign: "center", marginTop: 18, textDecorationLine: "underline" },
  row: { flexDirection: "row", gap: 12 },
  half: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  chip: { backgroundColor: "#27272A", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  chipText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  socialButton: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  socialGoogle: { backgroundColor: "#FFFFFF" },
  socialGoogleText: { color: "#1F1F1F", fontSize: 16, fontWeight: "600" },
  googleMark: { width: 20, height: 20 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#27272A" },
  dividerText: { color: "#71717A", fontSize: 12 },
  guestButton: {
    marginTop: 18,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "#27272A",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  guestButtonTitle: {
    color: "#F4F4F5",
    fontSize: 14,
    fontWeight: "600",
  },
  guestButtonSubtitle: {
    color: "#71717A",
    fontSize: 12,
    marginTop: 2,
    textAlign: "center",
  },
  fine: { color: "#71717A", fontSize: 12, marginTop: 18, lineHeight: 17, textAlign: "center" },
});
