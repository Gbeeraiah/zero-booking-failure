import type { Room } from '@/lib/data/types';
import { jaccardSimilarity } from './similarity';

export interface RoomComparison {
  isSameFamily: boolean;
  nameSimilarity: number;
}

/**
 * Family (pclnMasterRoomId / masterRoomId) is a reliable, data-driven "same
 * physical room" signal. When two rooms share a family, treat name closeness
 * as maximal (1) rather than relying on noisy text similarity. Otherwise,
 * fall back to Jaccard similarity on the display name.
 */
export function compareRooms(a: Room, b: Room): RoomComparison {
  if (a.familyId !== null && a.familyId === b.familyId) {
    return { isSameFamily: true, nameSimilarity: 1 };
  }
  return { isSameFamily: false, nameSimilarity: jaccardSimilarity(a.displayName, b.displayName) };
}
