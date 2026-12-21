// Re-export from modular sync utilities
// New code should import directly from "./sync/index" or "./sync/<module>.util"
export { getDeviceFingerprint, getDeviceHeaders } from "./sync/index";
export { registerSyncMutation, lookupSyncMutation } from "./sync/index";
export { formatGraphqlUrl } from "./sync/index";
export {
  syncMutation,
  enqueueAndSync,
  processSyncQueue,
  startSyncListener,
} from "./sync/index";
export {
  saveLocalOnly,
  getLocalPreference,
  getAllLocalPreferences,
  getLocalPreferencesByPrefix,
} from "./sync/index";
