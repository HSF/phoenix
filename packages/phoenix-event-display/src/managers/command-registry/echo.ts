/** Longest piece of caller-supplied text repeated back in a message. */
export const MAX_ECHO_CHARS = 60;

/** Longest command result shown as text. */
export const MAX_RESULT_CHARS = 400;

/** Most array items or object entries one result line lists. */
const MAX_ITEMS = 20;

/** Deepest nesting a result is followed into. */
const MAX_DEPTH = 3;

/**
 * Make a value safe to repeat back in a message. Argument values come from a
 * model, an agent or a loaded file, so they are kept to one line, stripped of
 * characters a reader cannot see, and cut to `max` characters (an ellipsis
 * marks the cut).
 * @param value The value to repeat.
 * @param max Most characters kept before the ellipsis.
 * @returns A short, single-line, visible version of the value.
 */
export function echoValue(value: unknown, max = MAX_ECHO_CHARS): string {
  // Pre-bound so a huge value is not scanned in full.
  const text = String(value)
    .slice(0, max * 4)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '')
    .replace(/[\u{E0000}-\u{E007F}]/gu, '');
  // Count by code point so an emoji is never cut in half.
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join('') + '…' : text;
}

/**
 * Render a command's result as plain text for display. Objects become
 * "key: value" lines, arrays comma lists, and `{label, value}` entries (the
 * shape of event metadata) read as "label: value". Every string is capped
 * with {@link echoValue}, long lists and deep nesting are cut, and the whole
 * text is capped at `max` characters.
 * @param value The result a command returned.
 * @param max Most characters kept before the ellipsis.
 * @returns The result as text, or '' when there is nothing to show.
 */
export function formatResult(value: unknown, max = MAX_RESULT_CHARS): string {
  const seen = new WeakSet<object>();
  const inline = (v: unknown, depth: number): string => {
    if (v === undefined || v === null) return '';
    if (typeof v === 'string') return echoValue(v);
    if (
      typeof v === 'number' ||
      typeof v === 'boolean' ||
      typeof v === 'bigint'
    ) {
      return String(v);
    }
    if (typeof v !== 'object') return '';
    if (seen.has(v) || depth > MAX_DEPTH) return '…';
    seen.add(v);
    if (Array.isArray(v)) {
      const items = v.slice(0, MAX_ITEMS).map((x) => inline(x, depth + 1));
      return items.join(', ') + (v.length > MAX_ITEMS ? ', …' : '');
    }
    const o = v as Record<string, unknown>;
    if ('label' in o && 'value' in o) {
      return `${inline(o['label'], depth + 1)}: ${inline(o['value'], depth + 1)}`;
    }
    return entries(o, depth).join('; ');
  };
  const entries = (o: Record<string, unknown>, depth: number) => {
    const keys = Object.keys(o);
    const lines = keys
      .slice(0, MAX_ITEMS)
      .map((k) => `${echoValue(k)}: ${inline(o[k], depth + 1)}`);
    if (keys.length > MAX_ITEMS) lines.push('…');
    return lines;
  };

  let text: string;
  if (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !('label' in value && 'value' in value)
  ) {
    // Top-level object: one entry per line.
    seen.add(value);
    text = entries(value as Record<string, unknown>, 0).join('\n');
  } else {
    text = inline(value, 0);
  }
  return text.length > max ? text.slice(0, max) + '…' : text;
}
