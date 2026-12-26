/** Reject mislabeled binary evidence before the existing Markdown link scan.
 * A literal U+FFFD in valid UTF-8 remains text; decoding errors do not.
 * ignoreBOM:true retains U+FEFF, matching readFileSync(path, 'utf8').
 */
export function decodeDocumentationMarkdown(bytes) {
  const [a,b,c,d] = bytes;
  if (a === 0x50 && b === 0x4b && ((c === 0x03 && d === 0x04) || (c === 0x05 && d === 0x06) || (c === 0x07 && d === 0x08))) {
    throw new Error('ZIP content under a Markdown extension');
  }
  if (bytes.includes(0)) throw new Error('NUL in Markdown source');
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error('invalid UTF-8 Markdown source');
  }
}
