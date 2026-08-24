import type { RateOption, RecommendationSlot, Recommendations, Room } from '@/lib/data/types';
import { determineBucket, flipRefundability, getCheapestMatchingRate } from './bucket';
import { compareRooms } from './family';

/**
 * Slot 1 — "closest price" alternative. Must preserve the customer's chosen
 * refundable+breakfast policy (falling back to the flipped-refundability
 * tier only if that bucket has no other room at all), so we never look like
 * we're baiting them into a pricier policy. Within that constraint, prefer
 * a room with the same bed count, then minimize the absolute price
 * difference from what they originally picked.
 */
export function pickClosestPriceAlternative(
  allRooms: Room[],
  selectedRoom: Room,
  selectedRate: RateOption
): RecommendationSlot | null {
  const primaryBucket = determineBucket(selectedRate);

  let bucket = primaryBucket;
  let tier: 'primary' | 'secondary' = 'primary';
  let candidates = collectCandidates(allRooms, selectedRoom, bucket);

  if (candidates.length === 0) {
    bucket = flipRefundability(primaryBucket);
    tier = 'secondary';
    candidates = collectCandidates(allRooms, selectedRoom, bucket);
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (a.bedCountMatch !== b.bedCountMatch) return a.bedCountMatch ? -1 : 1;
    const aDelta = Math.abs(a.rate.totalPrice - selectedRate.totalPrice);
    const bDelta = Math.abs(b.rate.totalPrice - selectedRate.totalPrice);
    return aDelta - bDelta;
  });

  const best = candidates[0];
  return {
    kind: 'closest-price',
    room: best.room,
    rate: best.rate,
    tier,
    bedCountMatch: best.bedCountMatch,
    isSameFamily: best.isSameFamily,
  };
}

/**
 * Slot 2 — "same room, higher price" upsell. Only the originally selected
 * room qualifies; we look at its other rates (any refundable/breakfast
 * combination), keep the ones priced above what the customer picked, and
 * offer the cheapest of those — the smallest possible upsell for a customer
 * motivated to keep that exact room (view, layout, etc).
 */
export function pickSameRoomUpsell(selectedRoom: Room, selectedRate: RateOption): RecommendationSlot | null {
  const higherPriced = selectedRoom.rates.filter(
    (rate) => rate.priceKey !== selectedRate.priceKey && rate.totalPrice > selectedRate.totalPrice
  );
  if (higherPriced.length === 0) return null;

  const cheapestUpsell = higherPriced.reduce((cheapest, rate) =>
    rate.totalPrice < cheapest.totalPrice ? rate : cheapest
  );

  return {
    kind: 'same-room-upsell',
    room: selectedRoom,
    rate: cheapestUpsell,
    tier: determineBucket(cheapestUpsell) === determineBucket(selectedRate) ? 'primary' : 'secondary',
    bedCountMatch: true,
    isSameFamily: true,
  };
}

export function buildRecommendations(allRooms: Room[], selectedRoomId: string, selectedRate: RateOption): Recommendations {
  const selectedRoom = allRooms.find((r) => r.roomId === selectedRoomId);
  if (!selectedRoom) return { closestPrice: null, sameRoomUpsell: null };

  return {
    closestPrice: pickClosestPriceAlternative(allRooms, selectedRoom, selectedRate),
    sameRoomUpsell: pickSameRoomUpsell(selectedRoom, selectedRate),
  };
}

interface Candidate {
  room: Room;
  rate: RateOption;
  bedCountMatch: boolean;
  isSameFamily: boolean;
}

function collectCandidates(allRooms: Room[], selectedRoom: Room, bucket: ReturnType<typeof determineBucket>): Candidate[] {
  const candidates: Candidate[] = [];

  for (const room of allRooms) {
    if (room.roomId === selectedRoom.roomId) continue;
    // Never recommend a downgrade — the alternative's room type must be the same tier or better.
    if (room.roomTypeTier < selectedRoom.roomTypeTier) continue;
    const rate = getCheapestMatchingRate(room, bucket);
    if (!rate) continue;

    const { isSameFamily } = compareRooms(selectedRoom, room);
    const bedCountMatch =
      selectedRoom.totalBeds !== null && room.totalBeds !== null && selectedRoom.totalBeds === room.totalBeds;

    candidates.push({ room, rate, bedCountMatch, isSameFamily });
  }

  return candidates;
}
