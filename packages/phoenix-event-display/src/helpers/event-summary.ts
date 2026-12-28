import type {
  PhoenixEventsData,
  PhoenixEventData,
  MissingEnergyParams,
} from '../lib/types/event-data';

/** Summary of a single event for browsing/filtering. */
export interface EventSummary {
  /** The key used to look up this event in PhoenixEventsData. */
  eventKey: string;
  /** Event number from metadata (if available). */
  eventNumber: string | number | undefined;
  /** Run number from metadata (if available). */
  runNumber: string | number | undefined;
  /** Total number of physics objects across all collections. */
  totalObjects: number;
  /** Count of objects per collection type (e.g. "Tracks": 42, "Jets": 5). */
  collectionCounts: { [typeName: string]: number };
  /** Missing transverse energy magnitude in MeV (NaN if no MET collection). */
  met: number;
}

/** Known collection types that hold arrays of physics objects. */
const OBJECT_COLLECTION_TYPES = [
  'Tracks',
  'Jets',
  'Hits',
  'CaloClusters',
  'CaloCells',
  'Muons',
  'Photons',
  'Electrons',
  'Vertices',
  'MissingEnergy',
  'PlanarCaloCells',
  'IrregularCaloCells',
] as const;

/**
 * Count all physics objects in a single event.
 * Each collection type (Tracks, Jets, etc.) can have multiple named sub-collections.
 */
function countCollections(eventData: PhoenixEventData): {
  counts: { [typeName: string]: number };
  total: number;
} {
  const counts: { [typeName: string]: number } = {};
  let total = 0;

  for (const typeName of OBJECT_COLLECTION_TYPES) {
    const typeData = eventData[typeName];
    if (!typeData || typeof typeData !== 'object') continue;

    let typeCount = 0;

    if (typeName === 'PlanarCaloCells') {
      // PlanarCaloCells has a special structure: { collName: { plane: [...], cells: [...] } }
      for (const collName of Object.keys(typeData)) {
        const coll = (typeData as any)[collName];
        if (coll?.cells && Array.isArray(coll.cells)) {
          typeCount += coll.cells.length;
        }
      }
    } else {
      // Standard structure: { collName: objectArray }
      for (const collName of Object.keys(typeData)) {
        const coll = (typeData as any)[collName];
        if (Array.isArray(coll)) {
          typeCount += coll.length;
        }
      }
    }

    if (typeCount > 0) {
      counts[typeName] = typeCount;
      total += typeCount;
    }
  }

  return { counts, total };
}

/**
 * Compute missing transverse energy magnitude from MET collections.
 * Returns NaN if no MET data is present.
 */
function computeMET(eventData: PhoenixEventData): number {
  const metCollections = eventData.MissingEnergy;
  if (!metCollections || typeof metCollections !== 'object') return NaN;

  // Use the first MET collection found, take its first entry
  for (const collName of Object.keys(metCollections)) {
    const metArray = metCollections[collName];
    if (Array.isArray(metArray) && metArray.length > 0) {
      const met = metArray[0] as MissingEnergyParams;
      if (met.etx !== undefined && met.ety !== undefined) {
        // Built from the components. `sumEt` is the scalar sum ET and is
        // deliberately not used here: it is much larger than the magnitude.
        return Math.sqrt(met.etx * met.etx + met.ety * met.ety);
      }
    }
  }

  return NaN;
}

/**
 * Build a summary for a single event.
 */
export function summarizeEvent(
  eventKey: string,
  eventData: PhoenixEventData,
): EventSummary {
  const { counts, total } = countCollections(eventData);
  const met = computeMET(eventData);

  return {
    eventKey,
    eventNumber:
      eventData['event number'] ?? eventData.eventNumber ?? undefined,
    runNumber: eventData['run number'] ?? eventData.runNumber ?? undefined,
    totalObjects: total,
    collectionCounts: counts,
    met,
  };
}

/**
 * Pre-scan all events and build a summary index.
 * This is the main entry point for the event browser.
 */
export function buildEventSummaries(
  eventsData: PhoenixEventsData,
): EventSummary[] {
  const summaries: EventSummary[] = [];

  for (const eventKey of Object.keys(eventsData)) {
    const eventData = eventsData[eventKey];
    if (eventData && typeof eventData === 'object') {
      summaries.push(summarizeEvent(eventKey, eventData));
    }
  }

  return summaries;
}

/** Detector-level types that are fixed per detector, not per event. */
const DETECTOR_LEVEL_TYPES = new Set([
  'CaloCells',
  'Hits',
  'PlanarCaloCells',
  'IrregularCaloCells',
]);

/**
 * Get all unique collection type names across all events.
 * Reconstructed physics objects are listed first, detector-level types last.
 */
export function getAvailableColumns(summaries: EventSummary[]): string[] {
  const columnSet = new Set<string>();
  for (const summary of summaries) {
    for (const typeName of Object.keys(summary.collectionCounts)) {
      columnSet.add(typeName);
    }
  }
  const reco: string[] = [];
  const detector: string[] = [];
  for (const col of Array.from(columnSet).sort()) {
    if (DETECTOR_LEVEL_TYPES.has(col)) {
      detector.push(col);
    } else {
      reco.push(col);
    }
  }
  return [...reco, ...detector];
}

/** Criteria for filtering a list of {@link EventSummary} entries. */
export interface EventSummaryFilter {
  /** Case-insensitive substring matched against eventKey, eventNumber, or runNumber. */
  query?: string;
  /** Minimum total physics object count (inclusive). */
  minObjects?: number;
  /** Maximum total physics object count (inclusive). */
  maxObjects?: number;
  /** Minimum missing transverse energy in MeV (inclusive). */
  minMet?: number;
  /** Maximum missing transverse energy in MeV (inclusive). */
  maxMet?: number;
  /** Collection types that must have at least one object in the event. */
  requiredTypes?: string[];
}

/**
 * Filter event summaries by text query, object count bounds, MET bounds,
 * and required collection types.
 */
export function filterEventSummaries(
  summaries: EventSummary[],
  filter: EventSummaryFilter = {},
): EventSummary[] {
  if (!Array.isArray(summaries)) {
    return [];
  }

  const query = filter.query?.trim().toLowerCase() ?? '';
  const hasMinObj =
    filter.minObjects !== undefined && Number.isFinite(filter.minObjects);
  const hasMaxObj =
    filter.maxObjects !== undefined && Number.isFinite(filter.maxObjects);
  const hasMinMet =
    filter.minMet !== undefined && Number.isFinite(filter.minMet);
  const hasMaxMet =
    filter.maxMet !== undefined && Number.isFinite(filter.maxMet);
  const required = filter.requiredTypes?.filter(Boolean) ?? [];

  return summaries.filter((s) => {
    if (query) {
      const keyMatch = s.eventKey.toLowerCase().includes(query);
      const evtMatch =
        s.eventNumber !== undefined &&
        String(s.eventNumber).toLowerCase().includes(query);
      const runMatch =
        s.runNumber !== undefined &&
        String(s.runNumber).toLowerCase().includes(query);
      if (!keyMatch && !evtMatch && !runMatch) return false;
    }

    if (hasMinObj && s.totalObjects < filter.minObjects!) return false;
    if (hasMaxObj && s.totalObjects > filter.maxObjects!) return false;

    if (hasMinMet && (!Number.isFinite(s.met) || s.met < filter.minMet!)) {
      return false;
    }
    if (hasMaxMet && (!Number.isFinite(s.met) || s.met > filter.maxMet!)) {
      return false;
    }

    for (const reqType of required) {
      if ((s.collectionCounts[reqType] ?? 0) <= 0) {
        return false;
      }
    }

    return true;
  });
}

/** Field name to sort {@link EventSummary} entries by (or a collection type name). */
export type EventSummarySortField =
  | 'eventKey'
  | 'eventNumber'
  | 'runNumber'
  | 'totalObjects'
  | 'met'
  | (string & {});

/**
 * Return a new array of event summaries sorted by the given field.
 * Missing or non-finite values always sort after valid values.
 */
export function sortEventSummaries(
  summaries: EventSummary[],
  field: EventSummarySortField,
  direction: 'asc' | 'desc' = 'asc',
): EventSummary[] {
  if (!Array.isArray(summaries)) {
    return [];
  }
  const dir = direction === 'desc' ? -1 : 1;

  const getValue = (s: EventSummary): string | number | undefined => {
    switch (field) {
      case 'eventKey':
        return s.eventKey;
      case 'eventNumber':
        return s.eventNumber;
      case 'runNumber':
        return s.runNumber;
      case 'totalObjects':
        return s.totalObjects;
      case 'met':
        return Number.isFinite(s.met) ? s.met : undefined;
      default:
        return s.collectionCounts[field] ?? 0;
    }
  };

  return [...summaries].sort((a, b) => {
    const va = getValue(a);
    const vb = getValue(b);
    const aMissing =
      va === undefined || (typeof va === 'number' && !Number.isFinite(va));
    const bMissing =
      vb === undefined || (typeof vb === 'number' && !Number.isFinite(vb));
    if (aMissing && bMissing) return 0;
    if (aMissing) return 1;
    if (bMissing) return -1;

    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    const na = Number(va);
    const nb = Number(vb);
    if (Number.isFinite(na) && Number.isFinite(nb)) {
      return (na - nb) * dir;
    }
    return String(va).localeCompare(String(vb)) * dir;
  });
}

/** Aggregate statistics across a dataset of {@link EventSummary} entries. */
export interface DatasetStats {
  /** Number of events in the dataset. */
  eventCount: number;
  /** Sum of physics objects across all events. */
  totalObjects: number;
  /** Minimum object count per event (0 if empty). */
  minObjects: number;
  /** Maximum object count per event (0 if empty). */
  maxObjects: number;
  /** Mean object count per event (0 if empty). */
  meanObjects: number;
  /** Number of events with a finite MET value. */
  metCount: number;
  /** Minimum finite MET in MeV (NaN if no finite MET). */
  minMet: number;
  /** Maximum finite MET in MeV (NaN if no finite MET). */
  maxMet: number;
  /** Mean finite MET in MeV (NaN if no finite MET). */
  meanMet: number;
}

/**
 * Compute aggregate object-count and MET statistics across event summaries.
 */
export function computeDatasetStats(summaries: EventSummary[]): DatasetStats {
  if (!Array.isArray(summaries) || summaries.length === 0) {
    return {
      eventCount: 0,
      totalObjects: 0,
      minObjects: 0,
      maxObjects: 0,
      meanObjects: 0,
      metCount: 0,
      minMet: NaN,
      maxMet: NaN,
      meanMet: NaN,
    };
  }

  let totalObjects = 0;
  let minObjects = Infinity;
  let maxObjects = -Infinity;
  let metCount = 0;
  let sumMet = 0;
  let minMet = Infinity;
  let maxMet = -Infinity;

  for (const s of summaries) {
    totalObjects += s.totalObjects;
    if (s.totalObjects < minObjects) minObjects = s.totalObjects;
    if (s.totalObjects > maxObjects) maxObjects = s.totalObjects;

    if (Number.isFinite(s.met)) {
      metCount++;
      sumMet += s.met;
      if (s.met < minMet) minMet = s.met;
      if (s.met > maxMet) maxMet = s.met;
    }
  }

  return {
    eventCount: summaries.length,
    totalObjects,
    minObjects,
    maxObjects,
    meanObjects: totalObjects / summaries.length,
    metCount,
    minMet: metCount > 0 ? minMet : NaN,
    maxMet: metCount > 0 ? maxMet : NaN,
    meanMet: metCount > 0 ? sumMet / metCount : NaN,
  };
}
