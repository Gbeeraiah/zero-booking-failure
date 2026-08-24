import { describe, expect, it } from 'vitest';
import type { RateOption, Room } from '@/lib/data/types';
import { buildRecommendations, confirmRecommendations, pickClosestPriceAlternative, pickSameRoomUpsell } from './recommend';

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

describe('pickClosestPriceAlternative', () => {
  it('prefers a bed-count match over a closer price when both are in the matching bucket', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 2, rates: [selectedRate] });

    const bedMatchButPricier = makeRoom({
      roomId: 'bed-match',
      totalBeds: 2,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 150 })],
    });
    const closerPriceWrongBeds = makeRoom({
      roomId: 'closer-price',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 105 })],
    });

    const result = pickClosestPriceAlternative([selected, bedMatchButPricier, closerPriceWrongBeds], selected, selectedRate);

    expect(result?.room.roomId).toBe('bed-match');
    expect(result?.bedCountMatch).toBe(true);
    expect(result?.tier).toBe('primary');
  });

  it('treats a room with MORE beds than the original as a bed-count match, not a mismatch', () => {
    // Regression test: a room with strictly fewer beds is a real downgrade to avoid, but a
    // room with more beds is not — it should never lose the tiebreak to a far pricier exact
    // match just because its bed count isn't identical.
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 1152.97 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate] });

    const closePriceMoreBeds = makeRoom({
      roomId: 'close-price-more-beds',
      totalBeds: 2,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 1160.96 })],
    });
    const exactBedsFarPricier = makeRoom({
      roomId: 'exact-beds-far-pricier',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 2683.98 })],
    });

    const result = pickClosestPriceAlternative([selected, closePriceMoreBeds, exactBedsFarPricier], selected, selectedRate);

    expect(result?.room.roomId).toBe('close-price-more-beds');
    expect(result?.bedCountMatch).toBe(true);
  });

  it('picks the closest price among candidates with the same bed-count status', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 2, rates: [selectedRate] });

    const closer = makeRoom({
      roomId: 'closer',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 110 })],
    });
    const farther = makeRoom({
      roomId: 'farther',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 200 })],
    });

    const result = pickClosestPriceAlternative([selected, closer, farther], selected, selectedRate);
    expect(result?.room.roomId).toBe('closer');
  });

  it('falls back to the flipped-refundability tier when the primary bucket has no other room', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', rates: [selectedRate] });

    const onlyRefundableMatch = makeRoom({
      roomId: 'refundable-alt',
      rates: [makeRate({ isRefundable: true, hasBreakfast: false, totalPrice: 90 })],
    });

    const result = pickClosestPriceAlternative([selected, onlyRefundableMatch], selected, selectedRate);
    expect(result?.room.roomId).toBe('refundable-alt');
    expect(result?.tier).toBe('secondary');
  });

  it('returns null when no other room has a rate in either tier', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', rates: [selectedRate] });
    const noMatch = makeRoom({ roomId: 'no-match', rates: [] });

    const result = pickClosestPriceAlternative([selected, noMatch], selected, selectedRate);
    expect(result).toBeNull();
  });

  it('never recommends a room-type downgrade even if it is the closest price', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', roomType: 'LUXURY SUITE', roomTypeTier: 3, rates: [selectedRate] });

    const cheaperButLowerTier = makeRoom({
      roomId: 'lower-tier',
      roomType: 'SUITE',
      roomTypeTier: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 101 })],
    });
    const pricierButSameTier = makeRoom({
      roomId: 'same-tier',
      roomType: 'LUXURY SUITE',
      roomTypeTier: 3,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 150 })],
    });

    const result = pickClosestPriceAlternative([selected, cheaperButLowerTier, pricierButSameTier], selected, selectedRate);
    expect(result?.room.roomId).toBe('same-tier');
  });
});

describe('pickSameRoomUpsell', () => {
  it('picks the cheapest higher-priced rate on the same room', () => {
    const selectedRate = makeRate({ priceKey: 'selected', totalPrice: 100 });
    const cheaperUpsell = makeRate({ priceKey: 'cheaper-upsell', totalPrice: 130, isRefundable: true });
    const pricierUpsell = makeRate({ priceKey: 'pricier-upsell', totalPrice: 200, isRefundable: true });
    const room = makeRoom({ rates: [selectedRate, cheaperUpsell, pricierUpsell] });

    const result = pickSameRoomUpsell(room, selectedRate);
    expect(result?.rate.priceKey).toBe('cheaper-upsell');
    expect(result?.kind).toBe('same-room-upsell');
    expect(result?.room.roomId).toBe(room.roomId);
  });

  it('ignores rates priced at or below the original', () => {
    const selectedRate = makeRate({ priceKey: 'selected', totalPrice: 100 });
    const sameOrCheaper = makeRate({ priceKey: 'cheaper', totalPrice: 90 });
    const room = makeRoom({ rates: [selectedRate, sameOrCheaper] });

    expect(pickSameRoomUpsell(room, selectedRate)).toBeNull();
  });

  it('returns null when the room has no other rate at all', () => {
    const selectedRate = makeRate({ priceKey: 'only-rate', totalPrice: 100 });
    const room = makeRoom({ rates: [selectedRate] });

    expect(pickSameRoomUpsell(room, selectedRate)).toBeNull();
  });
});

describe('buildRecommendations', () => {
  it('computes both slots independently', () => {
    const selectedRate = makeRate({ priceKey: 'selected', isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate, makeRate({ priceKey: 'upsell', totalPrice: 150, isRefundable: true })] });
    const otherRoom = makeRoom({
      roomId: 'other',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 120 })],
    });

    const recs = buildRecommendations([selected, otherRoom], 'selected', selectedRate);
    expect(recs.closestPrice?.room.roomId).toBe('other');
    expect(recs.sameRoomUpsell?.rate.priceKey).toBe('upsell');
  });

  it('returns null slots when the selected room cannot be found', () => {
    const selectedRate = makeRate();
    const recs = buildRecommendations([], 'missing', selectedRate);
    expect(recs).toEqual({ closestPrice: null, sameRoomUpsell: null });
  });

  it('pre-attempt picks always report priceConfirmedAtRank 0 — no check has run yet', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate] });
    const otherRoom = makeRoom({
      roomId: 'other',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 120 })],
    });

    const recs = buildRecommendations([selected, otherRoom], 'selected', selectedRate);
    expect(recs.closestPrice?.priceConfirmedAtRank).toBe(0);
  });
});

describe('confirmRecommendations', () => {
  // The simulated availability check (isRateStillAvailable) deterministically treats the
  // top-ranked candidate as already gone whenever a fallback candidate exists, so these
  // tests exercise real fall-through behavior rather than a random/happy-path stub.

  it('falls through to the next-best candidate when the top pick fails its check', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate] });
    const best = makeRoom({
      roomId: 'best',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 105 })],
    });
    const secondBest = makeRoom({
      roomId: 'second-best',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 130 })],
    });

    // Sanity check: without revalidation, the top pick would be "best".
    expect(pickClosestPriceAlternative([selected, best, secondBest], selected, selectedRate)?.room.roomId).toBe('best');

    const { recommendations, audit } = confirmRecommendations([selected, best, secondBest], 'selected', selectedRate);
    expect(recommendations.closestPrice?.room.roomId).toBe('second-best');
    expect(recommendations.closestPrice?.priceConfirmedAtRank).toBe(1);

    // Both candidates that were actually evaluated (the failed top pick, then the one that
    // passed) have their own result kept — not just the final winner.
    expect(audit.closestPrice).toHaveLength(2);
    expect(audit.closestPrice.map((c) => [c.room.roomId, c.priceConfirmed])).toEqual([
      ['best', false],
      ['second-best', true],
    ]);
  });

  it('stops checking as soon as a candidate passes — later candidates are never evaluated', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate] });
    const best = makeRoom({
      roomId: 'best',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 105 })],
    });
    const secondBest = makeRoom({
      roomId: 'second-best',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 130 })],
    });
    const thirdBest = makeRoom({
      roomId: 'third-best',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 999 })],
    });

    const { audit } = confirmRecommendations([selected, best, secondBest, thirdBest], 'selected', selectedRate);

    // Only the failed top pick and the passing next-best were ever checked — the third
    // candidate was never touched, proving the check doesn't eagerly scan every alternate.
    expect(audit.closestPrice.map((c) => c.room.roomId)).toEqual(['best', 'second-best']);
  });

  it('confirms the sole candidate on the first try when there is nothing to fall back to', () => {
    const selectedRate = makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 100 });
    const selected = makeRoom({ roomId: 'selected', totalBeds: 1, rates: [selectedRate] });
    const onlyAlternative = makeRoom({
      roomId: 'only',
      totalBeds: 1,
      rates: [makeRate({ isRefundable: false, hasBreakfast: false, totalPrice: 120 })],
    });

    const { recommendations, audit } = confirmRecommendations([selected, onlyAlternative], 'selected', selectedRate);
    expect(recommendations.closestPrice?.room.roomId).toBe('only');
    expect(recommendations.closestPrice?.priceConfirmedAtRank).toBe(0);
    expect(audit.closestPrice).toEqual([expect.objectContaining({ priceConfirmed: true })]);
  });

  it('applies the same fall-through behavior to the same-room upsell slot, checking every rate', () => {
    const selectedRate = makeRate({ priceKey: 'selected', totalPrice: 100 });
    const bestUpsell = makeRate({ priceKey: 'best-upsell', totalPrice: 120, isRefundable: true });
    const secondUpsell = makeRate({ priceKey: 'second-upsell', totalPrice: 150, isRefundable: true });
    const room = makeRoom({ roomId: 'selected', rates: [selectedRate, bestUpsell, secondUpsell] });

    const { recommendations, audit } = confirmRecommendations([room], 'selected', selectedRate);
    expect(recommendations.sameRoomUpsell?.rate.priceKey).toBe('second-upsell');
    expect(recommendations.sameRoomUpsell?.priceConfirmedAtRank).toBe(1);
    expect(audit.sameRoomUpsell.map((c) => [c.rate.priceKey, c.priceConfirmed])).toEqual([
      ['best-upsell', false],
      ['second-upsell', true],
    ]);
  });
});
