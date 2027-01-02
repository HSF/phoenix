import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { ControlsManager } from '../../../managers/three-manager/controls-manager';

describe('ControlsManager.getObjectPosition', () => {
  it('returns a position when the bounding sphere is not computed yet', () => {
    const group = new Group();
    const mesh = new Mesh(new BoxGeometry(1, 1, 1));
    group.add(mesh);
    expect(mesh.geometry.boundingSphere).toBeNull();

    const position = ControlsManager.prototype.getObjectPosition.call(
      {},
      mesh.uuid,
      group,
    );

    expect(position).toBeInstanceOf(Vector3);
  });
});
