// Centralized z-index constants for new usages added in this branch.
// Keep values identical to their original inline usages.

export const Z_INDEX_OVER_FULLSCREEN_SURFACE = 1300;
// Config/Settings modal
export const Z_INDEX_CONFIG_MODAL = 1400;

export const Z_INDEX_FILE_MANAGER_MODAL = 1200;

export const Z_INDEX_OVER_FILE_MANAGER_MODAL = 1300;

export const Z_INDEX_AUTOMATE_MODAL = 1100;
// Dropdowns/Popovers inside automation modals need to be above the modal
export const Z_INDEX_AUTOMATE_DROPDOWN = 1150;

// page editor Zindexes
export const Z_INDEX_HOVER_ACTION_MENU = 100;
// Modal that appears on top of config modal (e.g., restart confirmation, update modal)
export const Z_INDEX_OVER_CONFIG_MODAL = 2000;

// Onboarding sits below the cookie banner alone: the two are on screen together on first
// launch, and the banner was being dimmed and blocked by the card's overlay.
export const Z_INDEX_ONBOARDING_CARD = 1040;

// Floating viewer menus rendered through document.body portals.
export const Z_INDEX_VIEWER_FLOATING_MENU = 10000;

export const Z_INDEX_TOAST = 10001;
// A warning raised while the unsaved-changes prompt, which sits at the toast layer, waits on it.
export const Z_INDEX_OVER_UNSAVED_PROMPT = 10002;

export const Z_INDEX_SIGNATURE_OVERLAY = 1000;
export const Z_INDEX_SIGNATURE_OVERLAY_HANDLE = 1001;
export const Z_INDEX_SIGNATURE_OVERLAY_DELETE = 1002;
