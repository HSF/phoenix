/**
 * @jest-environment jsdom
 */
import { InstancedMesh } from 'three';
import { PhoenixObjects } from '../../loaders/objects/phoenix-objects';

describe('Instanced CaloCells with an invalid cell', () => {
  const good = { eta: 0.5, phi: 1, energy: 10 };

  it('should keep a valid bounding sphere', () => {
    const mesh = PhoenixObjects.getCaloCellsInstanced([
      { phi: 1, energy: 10 },
      { ...good },
    ]) as InstancedMesh;

    expect(mesh.count).toBe(2);
    expect(Number.isFinite(mesh.boundingSphere!.radius)).toBe(true);
    expect(Number.isFinite(mesh.boundingSphere!.center.x)).toBe(true);
  });
});
