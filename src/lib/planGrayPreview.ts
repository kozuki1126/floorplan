// Preview-only zoning symbols; not JIS material hatches.
const ZONE_HATCH: Record<string, string> = {
  kitchen: '<path d="M -2 8 L 8 -2 M 6 10 L 10 6" fill="none" stroke="#696969" stroke-width="0.9"/>',
  storage: '<path d="M 4 0 V 8" fill="none" stroke="#696969" stroke-width="0.9"/>',
  staff: '<path d="M 0 4 H 8" fill="none" stroke="#696969" stroke-width="0.9"/>',
  restroom: '<circle cx="4" cy="4" r="1.15" fill="#696969"/>',
  dining: '',
  entrance: '<path d="M 1 4 H 7 M 4 1 V 7" fill="none" stroke="#696969" stroke-width="0.9"/>',
};
function addZoneHatches(svg: string): string {
  const used = new Set<string>();
  const result = svg.replace(/<(?:polygon|rect)\b[^>]*>/g, tag => {
    const kind = tag.match(/\sdata-print-zone-kind="([^"]+)"/)?.[1];
    if (!kind || !Object.prototype.hasOwnProperty.call(ZONE_HATCH, kind) || !/\sfill="#[\da-f]+"/i.test(tag)) return tag;
    used.add(kind);
    return tag.replace(/(\sfill=")#[\da-f]+"/i, (_match, prefix: string) => `${prefix}url(#plan-gray-zone-${kind})"`);
  });
  if (!used.size) return result;
  if (!result.includes('<defs>')) throw new Error('Expected generated drawing definitions');
  const defs = [...used].sort().map(kind => `<pattern id="plan-gray-zone-${kind}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#f0f0f0"/>${ZONE_HATCH[kind]}</pattern>`).join('');
  return result.replace('<defs>', '<defs>' + defs);
}
/** Derived preview of our own generated A3 plan SVG, not a general SVG sanitizer or a JIS conformity profile. */
export function grayscalePlanPreview(svg: string): string {
  if (!/^<svg\b[^>]*\bdata-sheet-size="A3-landscape"[^>]*>/.test(svg) || svg.includes(' data-derived-preview="vector-grayscale"')) {
    throw new Error('Expected an original generated A3 plan SVG');
  }
  const colorToGray = (hex: string): string => {
    const short = hex.length === 3 || hex.length === 4;
    const bytes = short ? Array.from(hex, digit => digit + digit).join('') : hex;
    const r = parseInt(bytes.slice(0, 2), 16);
    const g = parseInt(bytes.slice(2, 4), 16);
    const b = parseInt(bytes.slice(4, 6), 16);
    const gray = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b).toString(16).padStart(2, '0');
    return '#' + gray.repeat(3) + bytes.slice(6);
  };
  const converted = svg.replace(/<(?:svg|g|rect|line|circle|ellipse|polygon|polyline|path|text|tspan|pattern|marker|stop)\b[^>]*>/g, tag =>
    tag.replace(/(\s(?:fill|stroke|stop-color)=")#([\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})"/gi,
      (_match, prefix: string, color: string) => prefix + colorToGray(color) + '"'));
  return addZoneHatches(converted).replace(/^<svg\b/, '<svg data-derived-preview="vector-grayscale"')
    .replace(/<desc>/, '<desc>ベクター要素のグレースケール試作。下図は原色、正本ではありません。用途識別パターンは独自記号です。')
    .replace('>初期検討用図面（施工・申請用途不可）</text>', '>灰色用途記号試作（正本・施工・申請不可）</text>');
}
