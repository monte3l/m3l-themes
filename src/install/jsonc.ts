/**
 * A dependency-free reader for JSON with comments (JSONC), the format of
 * Windows Terminal's settings.json.
 */

/** Index just past the string literal opening at `start`, or the text end. */
function stringEnd(text: string, start: number): number {
  let i = start + 1;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "\\") i += 2;
    else if (ch === '"') return i + 1;
    else i++;
  }
  return text.length;
}

function stripComments(text: string): { text: string; hadComments: boolean } {
  let out = "";
  let hadComments = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"') {
      const end = stringEnd(text, i);
      out += text.slice(i, end);
      i = end;
    } else if (ch === "/" && next === "/") {
      hadComments = true;
      const newline = text.indexOf("\n", i);
      i = newline === -1 ? text.length : newline;
    } else if (ch === "/" && next === "*") {
      hadComments = true;
      const close = text.indexOf("*/", i + 2);
      // An unterminated block comment is kept so the JSON parse fails on it.
      if (close === -1) return { text: out + text.slice(i), hadComments };
      out += " ";
      i = close + 2;
    } else {
      out += ch;
      i++;
    }
  }
  return { text: out, hadComments };
}

/**
 * Drops each comma whose next non-whitespace character is `}` or `]`, in one
 * forward scan: a comma is held back until the next significant character
 * decides whether it is kept, so the whole pass is linear in the text.
 */
function stripTrailingCommas(text: string): string {
  const out: string[] = [];
  let held = "";
  let i = 0;
  while (i < text.length) {
    const ch = text.charAt(i);
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      held += ch;
      i++;
      continue;
    }
    if (held.startsWith(",")) {
      // A trailing comma is dropped; the whitespace after it is kept.
      out.push(ch === "}" || ch === "]" ? held.slice(1) : held);
    } else {
      out.push(held);
    }
    held = "";
    if (ch === ",") {
      held = ch;
      i++;
    } else if (ch === '"') {
      const end = stringEnd(text, i);
      out.push(text.slice(i, end));
      i = end;
    } else {
      out.push(ch);
      i++;
    }
  }
  out.push(held);
  return out.join("");
}

/**
 * Turns JSONC into plain JSON text: removes `//` and `/* *\/` comments
 * outside strings, then trailing commas before `}` or `]`. String contents,
 * including `//`, `/*` and escaped quotes, stay intact. Malformed input is
 * passed through for `JSON.parse` to reject.
 *
 * @param text - The JSONC source.
 * @returns the JSON text and whether any comment was removed.
 *
 * @example
 * ```ts
 * import { jsoncToJson } from "./jsonc.js";
 *
 * const { json, hadComments } = jsoncToJson('{ "a": 1, // one\n}');
 * JSON.parse(json); // { a: 1 }, hadComments === true
 * ```
 */
export function jsoncToJson(text: string): {
  json: string;
  hadComments: boolean;
} {
  const stripped = stripComments(text);
  return {
    json: stripTrailingCommas(stripped.text),
    hadComments: stripped.hadComments,
  };
}
