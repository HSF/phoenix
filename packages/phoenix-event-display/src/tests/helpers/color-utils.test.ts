import { Color } from 'three';
import { parseColor } from '../../helpers/color-utils';

describe('parseColor', () => {
  let consoleWarn: jest.SpyInstance;

  beforeEach(() => {
    // `Color.set` warns for anything it cannot parse, so a warning means a
    // value reached it which should have been rejected first.
    consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarn.mockRestore();
  });

  it('reuses the supplied color without returning a stale result for invalid input', () => {
    const target = new Color();
    expect(parseColor('0xff0000', target)).toBe(target);
    expect(target.getHexString()).toBe('ff0000');
    expect(parseColor('not-a-color', target)).toBeUndefined();
  });

  it.each([
    // The same color is written in all of these ways in event data.
    ['ff0000', 'ff0000'],
    ['#ff0000', 'ff0000'],
    ['0xff0000', 'ff0000'],
    ['0x777777', '777777'],
    ['#8FF0A4', '8ff0a4'],
    ['f00', 'ff0000'],
    ['#f00', 'ff0000'],
    ['  #0adb2d  ', '0adb2d'],
    ['red', 'ff0000'],
    ['RED', 'ff0000'],
    ['rgb(255, 0, 0)', 'ff0000'],
    ['RGB(255,0,0)', 'ff0000'],
    ['rgb(100%, 0%, 0%)', 'ff0000'],
    ['RGBA(255, 0, 0, 1)', 'ff0000'],
    ['HSL(0, 100%, 50%)', 'ff0000'],
    ['HSLA(0, 100%, 50%, 1)', 'ff0000'],
    [0xff0000, 'ff0000'],
    [0, '000000'],
  ])('should parse %p as #%s', (value, expected) => {
    expect(parseColor(value)?.getHexString()).toBe(expected);
    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it.each([
    ['hsl(', 'hsl hue'],
    ['hsl(0, ', 'hsl saturation'],
    ['hsl(0, 100%, ', 'hsl lightness'],
    ['hsla(0, 100%, 50%, ', 'hsla alpha'],
    ['rgba(255, 0, 0, ', 'rgba alpha'],
  ])('should reject a very long number after %p quickly (%s)', (start) => {
    // Event files can come from anywhere, so a bad one must not freeze the
    // page. A pattern which backtracks needs seconds for this many digits.
    const value = start + '1'.repeat(50000) + 'x';
    const before = performance.now();
    expect(parseColor(value)).toBeUndefined();
    expect(performance.now() - before).toBeLessThan(500);
  });

  it.each([
    ['hsl(.5, 100%, 50%)', 'ff0200'],
    ['hsl(120.0, 100.0%, 50.0%)', '00ff00'],
    ['rgba(255, 0, 0, .5)', 'ff0000'],
    ['rgba(255, 0, 0, 0.5)', 'ff0000'],
  ])('should parse decimals in %p', (value, expected) => {
    expect(parseColor(value)?.getHexString()).toBe(expected);
  });

  it.each([['hsl(1., 100%, 50%)'], ['hsl(1.2.3, 100%, 50%)']])(
    'should reject the malformed decimal in %p',
    (value) => {
      expect(parseColor(value)).toBeUndefined();
    },
  );

  it('should copy a color instead of returning the same instance', () => {
    const color = new Color(0x00ff00);
    const parsed = parseColor(color);

    expect(parsed?.getHexString()).toBe('00ff00');
    expect(parsed).not.toBe(color);
  });

  it.each([
    [undefined],
    [null],
    [''],
    ['zzzzzz'],
    ['#12345'],
    // Hexadecimal of a length which is not a valid color.
    ['12'],
    ['rgb(bad)'],
    ['hsl(bad)'],
    ['rgb(255, 0)'],
    ['rgb(255, 0%, 0%)'],
    ['rgb(255, 0, 0) extra'],
    ['constructor'],
    ['toString'],
    ['__proto__'],
    [NaN],
    [{}],
  ])(
    'should return undefined for %p rather than a wrong color',
    (value: any) => {
      expect(parseColor(value)).toBeUndefined();
      expect(consoleWarn).not.toHaveBeenCalled();
    },
  );
});
