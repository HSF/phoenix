import type { Object3D } from 'three';

/**
 * Find the group of a collection in the event data of the scene.
 * A collection can have the same name as its type (e.g. Muons > Muons), so it
 * is looked up inside the type groups before searching the whole event data.
 * @param eventData Group containing the event data.
 * @param collectionName Name of the collection.
 * @returns The collection, or `undefined` if it is not in the event data.
 */
export function findCollection(
  eventData: Object3D | undefined,
  collectionName: string,
): Object3D | undefined {
  for (const typeGroup of eventData?.children ?? []) {
    const collection = typeGroup.children.find(
      (child) => child.name === collectionName,
    );
    if (collection) {
      return collection;
    }
  }
  return eventData?.getObjectByName(collectionName);
}
