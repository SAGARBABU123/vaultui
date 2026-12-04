/**
 * Vault Icons — batch W3: status badges with clearance + globe fills.
 *
 * The globe/server status variants had their badge sitting on top of the base
 * glyph (unreadable at 16 px) and the hemisphere fills collapsed to a disc.
 * Badges now sit clear of the base silhouette; globe fills are rings.
 *
 * Contract: 24 grid, 1.6 stroke, geometry inside 2.4–21.6.
 */

export const BATCH_ZZ_W3 = {
  "globe-x": "<circle cx=\"11\" cy=\"9.4\" r=\"6\"/>\n<path d=\"M5 9.4h12\"/>\n<ellipse cx=\"11\" cy=\"9.4\" rx=\"2.52\" ry=\"6\"/><circle cx=\"18.6\" cy=\"18.4\" r=\"3\"/>\n<path d=\"m17.3 17.1 2.6 2.6M19.9 17.1l-2.6 2.6\"/>",
  "globe-simple-x": "<circle cx=\"11\" cy=\"9.4\" r=\"6\"/><path d=\"M5 9.4h12\"/><circle cx=\"18.6\" cy=\"18.4\" r=\"3\"/>\n<path d=\"m17.3 17.1 2.6 2.6M19.9 17.1l-2.6 2.6\"/>",
  "globe-hemisphere-east": "<circle cx=\"12\" cy=\"12\" r=\"8.2\"/>\n<path d=\"M3.8 12h16.4\"/>\n<path d=\"M12 3.8c3 2.6 4.6 5.4 4.6 8.2s-1.6 5.6-4.6 8.2\"/>",
  "globe-hemisphere-west": "<circle cx=\"12\" cy=\"12\" r=\"8.2\"/>\n<path d=\"M3.8 12h16.4\"/>\n<path d=\"M12 3.8c-3 2.6-4.6 5.4-4.6 8.2s1.6 5.6 4.6 8.2\"/>",
  "server-check": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><circle cx=\"17.8\" cy=\"12\" r=\"3.4\"/>\n<path d=\"m16.2 12.1 1.2 1.2 2.2-2.3\"/>",
  "server-off": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><circle cx=\"17.8\" cy=\"12\" r=\"3.4\"/>\n<path d=\"M17.8 10.4v2.6M17.8 14.8h.01\"/>",
  "server-slash": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/>\n<path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><path d=\"M3.4 19.4 20.6 4.6\"/>",
};

export const BATCH_ZZ_W3_FILLS = {
  "globe-x": "<path d=\"M5 9.4a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Zm1.6 0a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0Z\" fill-rule=\"evenodd\"/><path d=\"M5 8.6h12v1.6H5Z\"/><path d=\"M8.7 4.6h1.6v11.6H8.7Z\"/><path d=\"M15.6 18.4a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM16.35 16.75L16.95 16.15L18.6 17.8L20.25 16.15L20.85 16.75L19.2 18.4L20.85 20.05L20.25 20.65L18.6 19L16.95 20.65L16.35 20.05L18 18.4Z\" fill-rule=\"evenodd\"/>",
  "globe-simple-x": "<path d=\"M5 9.4a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Zm1.6 0a4.4 4.4 0 1 0 8.8 0a4.4 4.4 0 1 0 -8.8 0Z\" fill-rule=\"evenodd\"/><path d=\"M5 8.6h12v1.6H5Z\"/><path d=\"M15.6 18.4a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM16.35 16.75L16.95 16.15L18.6 17.8L20.25 16.15L20.85 16.75L19.2 18.4L20.85 20.05L20.25 20.65L18.6 19L16.95 20.65L16.35 20.05L18 18.4Z\" fill-rule=\"evenodd\"/>",
  "globe-hemisphere-east": "<path d=\"M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4Zm0 1.6a6.6 6.6 0 1 1 0 13.2 6.6 6.6 0 0 1 0-13.2Z\" fill-rule=\"evenodd\"/><path d=\"M3.8 11.2h16.4v1.6H3.8Z\"/><path d=\"M11.2 3.8v16.4h1.6c2.6-2.6 4-5.4 4-8.2s-1.4-5.6-4-8.2Z\"/>",
  "globe-hemisphere-west": "<path d=\"M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4Zm0 1.6a6.6 6.6 0 1 1 0 13.2 6.6 6.6 0 0 1 0-13.2Z\" fill-rule=\"evenodd\"/><path d=\"M3.8 11.2h16.4v1.6H3.8Z\"/><path d=\"M12.8 3.8v16.4h-1.6c-2.6-2.6-4-5.4-4-8.2s1.4-5.6 4-8.2Z\"/>",
  "server-check": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><path d=\"M14.4 12a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0ZM15.69 11.83L16.98 13.12L19.77 10.3L20.52 11.05L16.98 14.55L14.94 12.51Z\" fill-rule=\"evenodd\"/>",
  "server-off": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><path d=\"M14.4 12a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0ZM16.92 9.28L18.68 9.28L18.68 12.75L16.92 12.75ZM16.92 13.5h1.77v1.56h-1.77Z\" fill-rule=\"evenodd\"/>",
  "server-slash": "<rect x=\"2.8\" y=\"6.4\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><rect x=\"2.8\" y=\"12.8\" width=\"9.6\" height=\"4.8\" rx=\"1.2\"/><path d=\"M5.4 8.8h1.8M5.4 15.2h1.8\"/><path d=\"M3.73 19.87 2.53 18.67 20.07 4.53l1.2 1.2Z\"/>",
};
