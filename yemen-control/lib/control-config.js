/**
 * The single editorial configuration for classification AND legend colours.
 * Rules are case-sensitive and evaluate the ORIGINAL properties.name verbatim.
 * Order matters: specific NSF / Giants Brigades wording precedes broad YNA.
 * These are provisional presentation categories derived from source wording.
 * They do not establish alliances, expand acronyms, or verify territorial control.
 * Unknowns (including AA Zuqar Island and Hanish Islands) must stay visible.
 * The muted, darker palette follows the supplied reference's teal/red tones;
 * the remaining display categories keep distinct hues. Opacity is shared here
 * so the rendered fills retain the reference's depth on a light basemap.
 */
export const CONTROL_PRESENTATION = Object.freeze({ fillOpacity: 0.82 });
export const CONTROL_RULES = Object.freeze([
  { group: 'Ansarallah', color: '#2D7974', matches: name => /^(Ansarallah-|Ansrallah-)/.test(name), description: 'Starts with Ansarallah- or Ansrallah-' },
  { group: 'STC', color: '#5B4779', matches: name => name.startsWith('STC-'), description: 'Starts with STC-' },
  { group: 'Southern forces', color: '#A27525', matches: name => name.startsWith('Southern forces'), description: 'Starts with Southern forces, including labels mentioning STC' },
  { group: 'NSF / Giants Brigades', color: '#2F5C7C', matches: name => name === 'NSF and Giants Brigades Taiz' || name.startsWith('YNA (NSF)(Giants Brigade)-'), description: 'Exact NSF and Giants Brigades Taiz, or prefix YNA (NSF)(Giants Brigade)-' },
  { group: 'YNA', color: '#9D414B', matches: name => /^(YNA-|YNA\*-)/.test(name), description: 'Starts with YNA- or YNA*-' },
  { group: 'KSA fortified post', color: '#715344', matches: name => name === 'KSA Fortified Post', description: 'Exact KSA Fortified Post' },
]);
export const UNCLASSIFIED = Object.freeze({ group: 'Unclassified', color: '#6D777F', description: 'No rule matched; needs editorial review' });
export const CONTROL_CATEGORIES = Object.freeze([...CONTROL_RULES, UNCLASSIFIED]);
export function classifyName(name) {
  const match = typeof name === 'string' && CONTROL_RULES.find(rule => rule.matches(name));
  const category = match || UNCLASSIFIED;
  return { control_group: category.group, control_color: category.color, classification_status: match ? 'matched' : 'needs_review' };
}
