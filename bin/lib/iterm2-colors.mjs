/**
 * Reads an iTerm2 colour preset (`.itermcolors`) back into hex colours, so
 * the contrast gate checks the presets the build actually wrote (tracker:
 * M3L-208). It reads only the plist shape `src/iterm2/preset.ts` writes.
 */

const ENTRY_RE = /<key>([^<]+)<\/key>\s*<dict>([\s\S]*?)<\/dict>/g;

/** One component of an entry as a byte, or a thrown error naming the key. */
function channel(key, body, name) {
  const match = new RegExp(
    `<key>${name} Component</key>\\s*<real>([^<]+)</real>`,
  ).exec(body);
  const value = match === null ? Number.NaN : Number(match[1]);
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`iTerm2 colour ${key} has no ${name} component in [0, 1]`);
  }
  return Math.round(value * 255)
    .toString(16)
    .padStart(2, "0");
}

/** Decodes the XML entities the preset writer escapes in a key. */
const unescape = (text) =>
  text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

/**
 * Parses a preset into iTerm2 key to opaque lowercase `#rrggbb`. Throws when
 * there is no colour entry, an entry is not sRGB or not opaque, or a
 * component is missing or outside `[0, 1]`.
 */
export function parseItermColors(plist) {
  const colors = {};
  for (const [, rawKey, body] of plist.matchAll(ENTRY_RE)) {
    const key = unescape(rawKey);
    if (!/<key>Color Space<\/key>\s*<string>sRGB<\/string>/.test(body)) {
      throw new Error(`iTerm2 colour ${key} is not in the sRGB colour space`);
    }
    if (channel(key, body, "Alpha") !== "ff") {
      throw new Error(`iTerm2 colour ${key} is not opaque`);
    }
    colors[key] =
      `#${channel(key, body, "Red")}${channel(key, body, "Green")}${channel(key, body, "Blue")}`;
  }
  if (Object.keys(colors).length === 0) {
    throw new Error("the preset has no colour entries");
  }
  return colors;
}
