import { describe, expect, it } from 'vitest';
import type { RateOption, Room } from '@/lib/data/types';
import { determineBucket, flipRefundability, getCheapestMatchingRate } from './bucket';

let rateCounter = 0;
function makeRate(overrides: Partial<RateOption> = {}): RateOption {
  rateCounter += 1;
  return {
    priceKey: `rate-${rateCounter}`,
    supplier: 'ENET',
    isRefundable: false,
    hasBreakfast: false,
    totalPrice: 100,
    averageNightlyRate: null,
    priceExcludingTax: null,
    strikeThroughPrice: null,
    savingsPct: null,
    currency: 'USD',
    maxOccupancy: null,
    pricedOccupancy: null,
    totalBeds: null,
    bedSummary: '',
    cancellationText: null,
    benefits: [],
    payWhenYouStayFlag: false,
    roomType: null,
    masterRoomId: null,
    pclnMasterRoomId: null,
    raw: {},
    ...overrides,
  };
}

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    roomId: 'room',
    displayName: 'Room',
    description: 'Description',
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

describe('determineBucket', () => {
  it('classifies all 4 combinations', () => {
    expect(determineBucket(makeRate({ isRefundable: true, hasBreakfast: true }))).toBe('refundable-breakfast');
    expect(determineBucket(makeRate({ isRefundable: true, hasBreakfast: false }))).toBe('refundable-no-breakfast');
    expect(determineBucket(makeRate({ isRefundable: false, hasBreakfast: true }))).toBe('nonrefundable-breakfast');
    expect(determineBucket(makeRate({ isRefundable: false, hasBreakfast: false }))).toBe('nonrefundable-no-breakfast');
  });
});

describe('flipRefundability', () => {
  it('preserves breakfast, flips refundable', () => {
    expect(flipRefundability('refundable-breakfast')).toBe('nonrefundable-breakfast');
    expect(flipRefundability('nonrefundable-breakfast')).toBe('refundable-breakfast');
    expect(flipRefundability('refundable-no-breakfast')).toBe('nonrefundable-no-breakfast');
    expect(flipRefundability('nonrefundable-no-breakfast')).toBe('refundable-no-breakfast');
  });
});

describe('getCheapestMatchingRate', () => {
  it('picks the cheapest rate among multiple suppliers matching the bucket', () => {
    const room = makeRoom({
      rates: [
        makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 300, supplier: 'BOOKING' }),
        makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 150, supplier: 'AGODA' }),
        makeRate({ isRefundable: true, hasBreakfast: false, totalPrice: 90, supplier: 'ENET' }),
      ],
    });

    const cheapest = getCheapestMatchingRate(room, 'nonrefundable-no-breakfast');
    expect(cheapest?.totalPrice).toBe(150);
    expect(cheapest?.supplier).toBe('AGODA');
  });

  it('returns null when a room has no rate matching the bucket', () => {
    const room = makeRoom({ rates: [makeRate({ isRefundable: true, hasBreakfast: true })] });
    expect(getCheapestMatchingRate(room, 'nonrefundable-no-breakfast')).toBeNull();
  });

  it('returns null for a room with no rates at all', () => {
    const room = makeRoom({ rates: [] });
    expect(getCheapestMatchingRate(room, 'nonrefundable-no-breakfast')).toBeNull();
  });
});
