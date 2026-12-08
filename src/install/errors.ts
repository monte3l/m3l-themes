/**
 * The typed error the install command raises for a runtime failure.
 */

/**
 * A runtime failure of the install command: an unsupported platform, a
 * missing asset, an unreadable or unparseable file, or a failed write. Its
 * message is one line for the user and names the file involved. `run()`
 * turns it into exit code 1.
 *
 * @example
 * ```ts
 * import { InstallError } from "./errors.js";
 *
 * throw new InstallError("cannot read /tmp/settings.json (EACCES)");
 * ```
 */
export class InstallError extends Error {
  /**
   * @param message - One user-facing line naming the file involved.
   * @param options - Standard error options, used to chain the `cause`.
   */
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "InstallError";
  }
}

/**
 * Reads the `code` of a Node system error (`ENOENT`, `EISDIR`, ...) as text,
 * without trusting the caught value's shape.
 *
 * @param error - Any caught value.
 * @returns the `code` as a string; `"undefined"` when the value has none.
 *
 * @example
 * ```ts
 * import { errorCode } from "./errors.js";
 *
 * try {
 *   await readFile(path, "utf8");
 * } catch (error) {
 *   if (errorCode(error) !== "ENOENT") throw error;
 * }
 * ```
 */
export function errorCode(error: unknown): string {
  return String(Reflect.get(Object(error) as object, "code"));
}

/**
 * Describes a caught error in a few words for a one-line message: its Node
 * `code` (`EACCES`, `EISDIR`, ...) when it has one, else its `message`.
 *
 * @param error - Any caught value.
 * @returns the code, the message, or the value as text.
 *
 * @example
 * ```ts
 * import { errorText, InstallError } from "./errors.js";
 *
 * try {
 *   await readFile(path, "utf8");
 * } catch (error) {
 *   throw new InstallError(`cannot read ${path} (${errorText(error)})`, {
 *     cause: error,
 *   });
 * }
 * ```
 */
export function errorText(error: unknown): string {
  const code: unknown = Reflect.get(Object(error) as object, "code");
  if (typeof code === "string") return code;
  return error instanceof Error ? error.message : String(error);
}
