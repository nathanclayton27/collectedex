// Whether this browser wants to be counted: the switch "Count what gets used" in the settings, and browsers that ask not to be tracked. The visit counter in the pages (build.js) asks the same.
export const counted = () => { try { if (localStorage.getItem('binder-count') === 'false') return false; } catch {} return !navigator.globalPrivacyControl && navigator.doNotTrack !== '1'; };
