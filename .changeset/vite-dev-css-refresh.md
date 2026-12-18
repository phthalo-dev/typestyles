---
'@typestyles/vite': patch
---

Dev server: `/typestyles.css` now updates after a style module changes. The watcher cleared the served CSS but not the memoized extraction run, so every later request returned the first result until the server restarted.
