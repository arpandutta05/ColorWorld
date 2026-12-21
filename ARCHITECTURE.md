# Architecture

React Router paths in main.jsx select the pages. Zustand carries a palette or saved project reference into the lazy editor. Catalogue.jsx filters the static dataset. Preferences, favourites and history use localStorage. The service worker caches successful same-origin GETs with a network-first strategy.

Camera.jsx owns stream lifetime. Editor.jsx records immutable surface operations and keeps 40 snapshots for undo. paint.js replays each mask in source pixel coordinates using connected RGB flood fill or Canvas paths. Erase subtracts alpha. The renderer measures local average luminance and modulates target RGB by pixel luminance deviations. Later layers take precedence in overlaps. New masks should avoid overlap. Preview settings apply globally. Export uses the same renderer without selection outlines.

projects.jsx stores the original working image, composite, settings, timestamps, shade metadata and mask operations in IndexedDB. JSON palette export excludes photos. Native sharing is initiated by the viewer. There is no remote API, admin login or server-side photo storage.

