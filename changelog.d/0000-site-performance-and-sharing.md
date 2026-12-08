- Load the Google web-font stylesheets non-blockingly (`media="print"` swap on
  load) so the first paint no longer waits on fonts.googleapis.com, give
  Cesium its own hashed vendor chunk so app deploys stop busting its
  immutable cache, add Open Graph and Twitter preview cards for link unfurls,
  and re-enable pinch-zoom (drop `maximum-scale=1`, WCAG 1.4.4) while keeping
  globe gestures by pinning `touch-action: none` to the scene canvas.
