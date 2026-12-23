import type { DirectionalLight, Object3D, Scene } from 'three';

/**
 * Count the renderable objects in a top-level group of the scene.
 * @param scene The three.js scene.
 * @param groupName Name of the group, for example `EventData` or `Geometries`.
 * @returns Number of meshes, lines and points which are visible.
 */
export function countVisible(scene: Scene, groupName: string): number {
  let count = 0;
  const visit = (object: Object3D | undefined) => {
    // An object is not rendered if any of its parents is hidden.
    if (!object?.visible) {
      return;
    }
    if ('geometry' in object) {
      count++;
    }
    object.children.forEach(visit);
  };
  visit(scene.getObjectByName(groupName));
  return count;
}

/**
 * Get the camera position from the light which follows the camera.
 * @param scene The three.js scene.
 * @returns Position of the main camera as `[x, y, z]`.
 */
export function cameraPosition(scene: Scene): [number, number, number] {
  const light = scene.children.find(
    (child) => (child as DirectionalLight).isDirectionalLight,
  );
  return light.position.toArray();
}
