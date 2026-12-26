/** Public adapter for cross-domain Office room synchronization. */
export { queueOfficeRoomSync } from './officeRoomSync';
export type { OfficeRoomSyncRequest, OfficeSyncedRoomKind } from './officeRoomSync';
export {officePortrait} from './officeArt/officePortrait';
export {readLocalOfficeConfiguration} from './office/officeConfiguration';
export {useOfficeRuntime} from './office/useOfficeRuntime';
export type { OfficeAppearance } from './officeArt/wardrobe';
export { captureSpace, type SpaceCapture } from './space22/captureSpace';
