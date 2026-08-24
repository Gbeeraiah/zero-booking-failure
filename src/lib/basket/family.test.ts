import { describe, expect, it } from 'vitest';
import type { Room } from '@/lib/data/types';
import { compareRooms } from './family';

function makeRoom(overrides: Partial<Room>): Room {
  return {
    roomId: 'r1',
    displayName: 'Deluxe Suite',
    description: 'A nice suite',
    roomSize: null,
    imageUrl: null,
    familyId: null,
    totalBeds: null,
    roomType: 'SUITE',
    roomTypeTier: 1,
    rates: [],
    ...overrides,
  };
}

describe('compareRooms', () => {
  it('treats rooms sharing a non-null familyId as an exact family match', () => {
    const a = makeRoom({ roomId: 'a', familyId: 'FAMILY-1', displayName: '2 Double Beds - Suite' });
    const b = makeRoom({ roomId: 'b', familyId: 'FAMILY-1', displayName: '1 King Bed - Suite' });

    const result = compareRooms(a, b);
    expect(result.isSameFamily).toBe(true);
    expect(result.nameSimilarity).toBe(1);
  });

  it('falls back to Jaccard text similarity when familyId differs', () => {
    const a = makeRoom({ roomId: 'a', familyId: 'FAMILY-1', displayName: 'Deluxe Suite' });
    const b = makeRoom({ roomId: 'b', familyId: 'FAMILY-2', displayName: 'Standard Room' });

    const result = compareRooms(a, b);
    expect(result.isSameFamily).toBe(false);
    expect(result.nameSimilarity).toBe(0);
  });

  it('falls back to Jaccard text similarity when familyId is null on either side', () => {
    const a = makeRoom({ roomId: 'a', familyId: null, displayName: 'Deluxe Suite' });
    const b = makeRoom({ roomId: 'b', familyId: null, displayName: 'Deluxe Suite' });

    const result = compareRooms(a, b);
    expect(result.isSameFamily).toBe(false);
    expect(result.nameSimilarity).toBe(1);
  });
});
