/**
 * Device-protected key/value storage. On a phone this is the iOS Keychain /
 * Android Keystore (AGENTS.md §5). The web build swaps in secureStorage.web.ts,
 * because a browser has no keychain.
 */
export {
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  deleteItemAsync,
  getItem,
  getItemAsync,
  setItemAsync,
  type SecureStoreOptions,
} from "expo-secure-store";
