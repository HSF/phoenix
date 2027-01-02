import { Color } from 'three';

/**
 * Hexadecimal colours as they appear in event data, with an optional `#` or
 * `0x` prefix and either three or six digits.
 */
const HEX_COLOR = /^(?:0x|#)?((?:[0-9a-f]{3}){1,2})$/i;

/**
 * Functional CSS colour styles supported by Three.js `Color.setStyle`,
 * matched against a lowercased string because Three.js checks model names
 * case-sensitively and does not anchor the end of the expression.
 *
 * Decimals are written as `\d+(?:\.\d+)?|\.\d+` and not as the shorter
 * `\d*\.?\d+`, which can split a run of digits in many ways and so takes
 * quadratic time on a long one.
 */
const FUNCTIONAL_COLOR =
  /^(?:rgba?\(\s*(?:\d+\s*,\s*\d+\s*,\s*\d+|\d+%\s*,\s*\d+%\s*,\s*\d+%)\s*(?:,\s*(?:\d+(?:\.\d+)?|\.\d+)\s*)?\)|hsla?\(\s*(?:\d+(?:\.\d+)?|\.\d+)\s*,\s*(?:\d+(?:\.\d+)?|\.\d+)%\s*,\s*(?:\d+(?:\.\d+)?|\.\d+)%\s*(?:,\s*(?:\d+(?:\.\d+)?|\.\d+)\s*)?\))$/;

/**
 * Parse a colour as it may appear in event data.
 *
 * Event data is written by many different producers, so the same colour turns
 * up as `ff0000`, `#ff0000` or `0xff0000`. All three are accepted here, along
 * with a number, an existing `Color`, and any style `Color.set` understands
 * (`rgb(...)`, `hsl(...)`, or a named colour).
 *
 * Anything unrecognised gives `undefined` rather than a silently wrong colour,
 * so callers can fall back to a sensible default of their own - see
 * `EVENT_DATA_TYPE_COLORS`.
 * @param value Colour to parse.
 * @param target Optional reusable output for bulk rendering.
 * @returns The parsed colour, or `undefined` if it could not be parsed.
 */
export function parseColor(value: any, target?: Color): Color | undefined {
  if (value instanceof Color) {
    return target ? target.copy(value) : value.clone();
  }

  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? (target ?? new Color()).setHex(value)
      : undefined;
  }

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmedValue = value.trim();

  const hexColor = HEX_COLOR.exec(trimmedValue);
  if (hexColor) {
    return (target ?? new Color()).setStyle(`#${hexColor[1]}`);
  }

  const lowerValue = trimmedValue.toLowerCase();

  // `Color.set` warns on the console and silently returns white for anything it
  // does not recognise, so only hand it styles which are known to be valid.
  // Pass lowercased functional styles because `Color.setStyle` matches model
  // names case-sensitively, and check own keys on `Color.NAMES` to skip
  // inherited properties such as `constructor` and `__proto__`.
  if (
    FUNCTIONAL_COLOR.test(lowerValue) ||
    Object.prototype.hasOwnProperty.call(Color.NAMES, lowerValue)
  ) {
    return (target ?? new Color()).setStyle(lowerValue);
  }

  return undefined;
}
