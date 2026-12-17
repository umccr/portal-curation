// Local placeholder only. Deployed, the portal's env config Lambda writes /curation/env.js with
// this environment's settings, and the pipeline never uploads this file. Locally, start.sh exports
// the same keys as VITE_* variables instead (see src/utils/env.ts).
window.config = {};
