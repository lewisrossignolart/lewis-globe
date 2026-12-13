/* Settings for the photo form. Safe to be public (no secrets here).
   Leave WORKER_URL empty = DEMO mode: the form works on screen but sends nothing. */
window.GLOBE_CONFIG = {
  WORKER_URL: "https://lewis-globe-worker.lewisrossignolart.workers.dev",
  TURNSTILE_SITEKEY: "0x4AAAAAAGqdaIblsx-q3ZJw",
  // Launch setting: true hides the "Back to the globe" link on the photo form while the globe page is hidden.
  // Set to false (or add ?hideGlobe=0 to the form URL) to bring the link back when the globe goes live.
  HIDE_GLOBE_LINKS: true
};
