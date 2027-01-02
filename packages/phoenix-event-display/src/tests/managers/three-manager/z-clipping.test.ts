/**
 * @jest-environment jsdom
 */
import { Plane, Vector3 } from 'three';
import { RendererManager } from '../../../managers/three-manager/renderer-manager';
import { ThreeManager } from '../../../managers/three-manager/index';

describe('ThreeManager Z clipping', () => {
  let three: any;
  let planes: any[];
  const cut = (z: number) => three.isZClipped(new Vector3(0, 0, z));

  beforeEach(() => {
    three = Object.create(ThreeManager.prototype);
    three.zClipPlane = new Plane(new Vector3(0, 0, -1), 0);
    three.zClipEnabled = false;
    three.rendererManager = {
      setGlobalClippingPlanes: (value: any[]) => (planes = value),
    };
  });

  it('should cut beyond the position', () => {
    three.setZClipping(true, 5000);
    expect(planes).toHaveLength(1);
    expect(cut(6000)).toBe(true);
    expect(cut(4000)).toBe(false);
  });

  it('should cut the other side when flipped', () => {
    three.setZClipping(true, 5000, true);
    expect(cut(4000)).toBe(true);
    expect(cut(6000)).toBe(false);
  });

  it('should cut nothing when disabled', () => {
    three.setZClipping(false, 5000);
    expect(planes).toEqual([]);
    expect(cut(6000)).toBe(false);
  });

  it('should clip renderers added after it was enabled', () => {
    const manager: any = Object.create(RendererManager.prototype);
    manager.renderers = [];
    const plane = new Plane(new Vector3(0, 0, -1), 0);
    manager.setGlobalClippingPlanes([plane]);
    const late: any = { clippingPlanes: [] };
    manager.addRenderer(late);
    expect(late.clippingPlanes).toEqual([plane]);
  });
});
