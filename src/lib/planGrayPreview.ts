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
  return converted.replace(/^<svg\b/, '<svg data-derived-preview="vector-grayscale"')
    .replace(/<desc>/, '<desc>ベクター要素のグレースケール試作。下図は原色、正本ではありません。')
    .replace('>初期検討用図面（施工・申請用途不可）</text>', '>灰色試作図（正本・施工・申請不可）</text>');
}
