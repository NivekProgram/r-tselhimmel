/**
 * Leichte Verschleierung der Lösungen in den ausgelieferten Daten, damit niemand die
 * Lösung „aus Versehen“ im Quelltext sieht. Das ist KEIN Schutz gegen Neugierige –
 * ohne Server ist das nicht möglich.
 */

const SCHLUESSEL = [0x52, 0xc3, 0x74, 0x53, 0x45, 0x4c, 0x48, 0x31];

function bytesZuBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function base64ZuBytes(text: string): Uint8Array {
  const s = atob(text);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

export function verschleiere(daten: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(daten));
  const out = bytes.map((b, i) => b ^ SCHLUESSEL[i % SCHLUESSEL.length]);
  return bytesZuBase64(out.reverse());
}

export function entschleiere<T>(text: string): T {
  const bytes = base64ZuBytes(text).reverse();
  const out = bytes.map((b, i) => b ^ SCHLUESSEL[i % SCHLUESSEL.length]);
  return JSON.parse(new TextDecoder().decode(out)) as T;
}
