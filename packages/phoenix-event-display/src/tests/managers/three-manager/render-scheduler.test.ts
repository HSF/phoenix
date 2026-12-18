import { RenderScheduler } from '../../../managers/three-manager/render-scheduler';

describe('RenderScheduler', () => {
  let scheduler: RenderScheduler;

  /** Times of the frames that are drawn when one frame runs every 16 ms from `from` to `to`. */
  const drawnFrames = (from: number, to: number, changing = false) => {
    const drawn: number[] = [];
    for (let now = from; now <= to; now += 16) {
      if (scheduler.shouldRender(now, changing)) {
        drawn.push(now);
      }
    }
    return drawn;
  };

  beforeEach(() => {
    scheduler = new RenderScheduler(1000, 1000);
  });

  it('should draw the first frame', () => {
    expect(scheduler.shouldRender(0, false)).toBe(true);
  });

  it('should only draw once per idle interval when nothing changes', () => {
    scheduler.shouldRender(0, false);

    expect(drawnFrames(16, 3000)).toEqual([1008, 2016]);
  });

  it('should draw every frame while the picture is changing', () => {
    scheduler.shouldRender(0, false);

    expect(drawnFrames(16, 160, true)).toHaveLength(10);
  });

  it('should keep drawing every frame for a while after a change', () => {
    scheduler.shouldRender(0, false);
    scheduler.shouldRender(2000, true);

    const drawn = drawnFrames(2016, 4100);
    // Every frame until 1 s after the change, then one frame per second again.
    expect(drawn.filter((now) => now < 3000)).toHaveLength(62);
    expect(drawn.filter((now) => now >= 3000)).toEqual([4000]);
  });

  it('should draw the next frame and keep drawing after a request', () => {
    scheduler.shouldRender(0, false);
    scheduler.shouldRender(16, false);
    scheduler.requestRender(500);

    expect(scheduler.shouldRender(510, false)).toBe(true);
    expect(scheduler.shouldRender(1400, false)).toBe(true);
    expect(scheduler.shouldRender(1600, false)).toBe(false);
  });

  it('should not shorten the drawing time with an earlier request', () => {
    scheduler.requestRender(5000);
    scheduler.requestRender(100);

    expect(scheduler.shouldRender(5500, false)).toBe(true);
    expect(scheduler.shouldRender(5900, false)).toBe(true);
  });

  it('should draw every frame when disabled', () => {
    scheduler.shouldRender(0, false);
    scheduler.enabled = false;

    expect(drawnFrames(16, 160)).toHaveLength(10);
  });
});
