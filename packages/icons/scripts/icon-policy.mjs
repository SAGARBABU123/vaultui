/**
 * Vault Icons — craft policy.
 *
 * Documented exceptions so the validator reports signal, not taste:
 *   - glyphs that are asymmetric on purpose (their offset carries meaning)
 *   - name pairs that are meant to share one drawing (synonyms users search)
 *
 * Everything else must be unique and optically centred.
 */

/** Centre offset is meaningful for these families — do not warn on them. */
export const ASYMMETRIC_BY_DESIGN =
  /^(align-|arrow-|caret-|chevron-|indent|outdent|text-align|list-|sort-|upload|download|external-link|sign-in|sign-out|log-in|log-out|corner|sidebar|panel|tray|queue|skip-|row-|column-|cell-signal-)/;

/**
 * Deliberate duplicates: two names, one drawing. Keep this list tiny and
 * justified — every entry is a drawing we accept as identical.
 */
export const INTENTIONAL_DUPLICATES = [
  ["gear", "settings"],
  ["sidebar", "sidebar-simple"],
];

/** Optical thresholds used by the validator and the QA sheet. */
export const CRAFT = {
  grid: 24,
  liveArea: [2.4, 21.6],
  minExtent: 12.5,
  maxCentreOffset: 2,
  maxDensity: 0.85,
  stroke: { thin: 0.9, light: 1.25, regular: 1.6, bold: 2.4 },
};
