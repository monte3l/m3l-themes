/**
 * Reads a JetBrains colour scheme (`.icls`) back into hex colours, so the
 * contrast gate checks the schemes the build actually wrote (tracker:
 * M3L-211). It reads only the XML shape `src/jetbrains/scheme.ts` writes.
 */

const OPTION_RE = /<option name="([^"]*)"(?: value="([^"]*)")?\s*(\/?)>/g;

/** Decodes the XML entities the scheme writer escapes in an attribute value. */
const unescape = (text) =>
  text
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

/**
 * Parses a scheme into flat key to opaque lowercase `#rrggbb`: a colour
 * option under its name, an attribute colour as `<ATTRIBUTE>.<OPTION>`.
 * `EFFECT_TYPE` is not a colour and is left out. Throws, naming the key,
 * when a colour value is not six hex digits.
 */
export function parseIcls(xml) {
  const colors = {};
  let attribute;
  for (const [, rawName, rawValue, selfClosing] of xml.matchAll(OPTION_RE)) {
    const name = unescape(rawName);
    if (rawValue === undefined) {
      // An opening `<option name="X">` starts an attribute's options.
      attribute = selfClosing === "/" ? undefined : name;
      continue;
    }
    if (name === "EFFECT_TYPE") continue;
    const key = attribute === undefined ? name : `${attribute}.${name}`;
    if (!/^[0-9a-f]{6}$/i.test(rawValue)) {
      throw new Error(
        `JetBrains colour ${key} is ${JSON.stringify(rawValue)}, not six hex digits`,
      );
    }
    colors[key] = `#${rawValue.toLowerCase()}`;
  }
  return colors;
}
