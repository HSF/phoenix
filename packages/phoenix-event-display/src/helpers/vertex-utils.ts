/**
 * Normalize legacy 1D vertex track links (`string` / `number[]`) into the
 * multi-collection 2D form (`string[]` / `number[][]`).
 * @param vertex Vertex parameters or `userData` containing linked track data.
 * @returns Normalized `linkedTrackCollection` and `linkedTracks`.
 */
export function normalizeVertexLinks(vertex?: {
  linkedTrackCollection?: string | string[];
  linkedTracks?: number[] | number[][];
}): {
  linkedTrackCollection?: string[];
  linkedTracks?: number[][];
} {
  const { linkedTrackCollection, linkedTracks } = vertex ?? {};

  const normalizedCollections =
    typeof linkedTrackCollection === 'string'
      ? linkedTrackCollection
        ? [linkedTrackCollection]
        : []
      : linkedTrackCollection;

  let normalizedTracks: number[][] | undefined;
  if (Array.isArray(linkedTracks)) {
    if (linkedTracks.some(Array.isArray)) {
      normalizedTracks = linkedTracks as number[][];
    } else if (
      linkedTracks.length > 0 ||
      typeof linkedTrackCollection === 'string'
    ) {
      normalizedTracks = [linkedTracks as number[]];
    } else {
      normalizedTracks = [];
    }
  } else {
    normalizedTracks = linkedTracks;
  }

  return {
    linkedTrackCollection: normalizedCollections,
    linkedTracks: normalizedTracks,
  };
}
