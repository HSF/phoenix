import { Vector3 } from 'three';
import { ThreeManager } from '../../../managers/three-manager';

describe('ThreeManager persistent 3D measurements', () => {
  it('stores, removes, and clears multiple distance and angle measurements', () => {
    const three = Object.create(ThreeManager.prototype) as ThreeManager;
    (three as any).measurements = [];
    (three as any).nextMeasurementId = 1;

    const d1 = three.addDistanceMeasurement(
      new Vector3(0, 0, 0),
      new Vector3(30, 40, 0),
    );
    const a1 = three.addAngleMeasurement(
      new Vector3(1, 0, 0),
      new Vector3(0, 0, 0),
      new Vector3(0, 1, 0),
    );
    // Non-origin vertex: angle is around vertex, while Δη/Δφ are from origin.
    const a2 = three.addAngleMeasurement(
      new Vector3(1, 0, 0),
      new Vector3(0, 0, 1),
      new Vector3(0, 1, 0),
    );

    expect(d1.kind).toBe('distance');
    expect(d1.distance).toBeCloseTo(5, 6);
    expect(a1.kind).toBe('angle');
    expect(a1.angleDeg).toBeCloseTo(90, 6);
    expect(a1.deltaEta).toBeCloseTo(0, 6);
    expect(Math.abs(a1.deltaPhi)).toBeCloseTo(Math.PI / 2, 6);
    expect(a2.angleDeg).toBeCloseTo(60, 6);
    expect(a2.deltaEta).toBeCloseTo(0, 6);
    expect(Math.abs(a2.deltaPhi)).toBeCloseTo(Math.PI / 2, 6);
    expect(three.getMeasurements()).toHaveLength(3);

    expect(three.removeMeasurement(d1.id)).toBe(true);
    expect(three.removeMeasurement(999)).toBe(false);
    expect(three.getMeasurements()).toHaveLength(2);

    three.clearMeasurements();
    expect(three.getMeasurements()).toEqual([]);
  });
});
