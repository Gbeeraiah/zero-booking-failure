import type { CheckedCandidate, RateOption, RecommendationSlot, Recommendations, RevalidationAudit, Room } from '@/lib/data/types';
import { determineBucket, flipRefundability, getCheapestMatchingRate } from './bucket';
import { compareRooms } from './family';
import { isRateStillAvailable } from '@/lib/booking/revalidateRate';

export interface Candidate {
  room: Room;
  rate: RateOption;
  /** No downgrade in sleeping capacity — the candidate has the same or more beds than the original. */
  bedCountMatch: boolean;
  isSameFamily: boolean;
  tier: 'primary' | 'secondary';
}

/**
 * Slot 1 — "closest price" alternative. Must preserve the customer's chosen
 * refundable+breakfast policy (falling back to the flipped-refundability
 * tier only if that bucket has no other room at all), so we never look like
 * we're baiting them into a pricier policy. Within that constraint, prefer
 * a room that doesn't downgrade sleeping capacity (same or more beds —
 * fewer beds is the only real mismatch), then minimize the absolute price
 * difference from what they originally picked. Returns the full ranked
 * list (best first) so a caller can fall through to the next candidate if
 * the top one fails a later availability check.
 */
export function rankClosestPriceCandidates(allRooms: Room[], selectedRoom: Room, selectedRate: RateOption): Candidate[] {
  const primaryBucket = determineBucket(selectedRate);

  let bucket = primaryBucket;
  let tier: 'primary' | 'secondary' = 'primary';
  let candidates = collectCandidates(allRooms, selectedRoom, bucket);

  if (candidates.length === 0) {
    bucket = flipRefundability(primaryBucket);
    tier = 'secondary';
    candidates = collectCandidates(allRooms, selectedRoom, bucket);
  }

  if (candidates.length === 0) return [];

  candidates.sort((a, b) => {
    if (a.bedCountMatch !== b.bedCountMatch) return a.bedCountMatch ? -1 : 1;
    const aDelta = Math.abs(a.rate.totalPrice - selectedRate.totalPrice);
    const bDelta = Math.abs(b.rate.totalPrice - selectedRate.totalPrice);
    return aDelta - bDelta;
  });

  return candidates.map((c) => ({ ...c, tier }));
}

export function pickClosestPriceAlternative(
  allRooms: Room[],
  selectedRoom: Room,
  selectedRate: RateOption
): RecommendationSlot | null {
  const ranked = rankClosestPriceCandidates(allRooms, selectedRoom, selectedRate);
  return unratifiedTopCandidateToSlot(ranked, 'closest-price');
}

/**
 * Slot 2 — "same room, higher price" upsell. Only the originally selected
 * room qualifies; we look at its other rates (any refundable/breakfast
 * combination), keep the ones priced above what the customer picked, and
 * rank them cheapest-first — the smallest possible upsell for a customer
 * motivated to keep that exact room (view, layout, etc) is the best
 * candidate, with pricier rates as fallbacks.
 */
export function rankSameRoomUpsellCandidates(selectedRoom: Room, selectedRate: RateOption): Candidate[] {
  const higherPriced = selectedRoom.rates.filter(
    (rate) => rate.priceKey !== selectedRate.priceKey && rate.totalPrice > selectedRate.totalPrice
  );
  if (higherPriced.length === 0) return [];

  const sorted = [...higherPriced].sort((a, b) => a.totalPrice - b.totalPrice);

  return sorted.map((rate) => ({
    room: selectedRoom,
    rate,
    bedCountMatch: true,
    isSameFamily: true,
    tier: determineBucket(rate) === determineBucket(selectedRate) ? 'primary' : 'secondary',
  }));
}

export function pickSameRoomUpsell(selectedRoom: Room, selectedRate: RateOption): RecommendationSlot | null {
  const ranked = rankSameRoomUpsellCandidates(selectedRoom, selectedRate);
  return unratifiedTopCandidateToSlot(ranked, 'same-room-upsell');
}

export function buildRecommendations(allRooms: Room[], selectedRoomId: string, selectedRate: RateOption): Recommendations {
  const selectedRoom = allRooms.find((r) => r.roomId === selectedRoomId);
  if (!selectedRoom) return { closestPrice: null, sameRoomUpsell: null };

  return {
    closestPrice: pickClosestPriceAlternative(allRooms, selectedRoom, selectedRate),
    sameRoomUpsell: pickSameRoomUpsell(selectedRoom, selectedRate),
  };
}

/**
 * Runs the simulated price/availability check candidate by candidate, in
 * ranked order, stopping the instant one passes. Ranking already put the
 * best candidate first, so in the common case (the top pick is still good)
 * this checks exactly one candidate — it does not eagerly check the whole
 * list "just in case," since failures are the rare case, not the norm, and
 * paying for every alternate's check up front would be wasted work almost
 * every time. Every candidate that *was* checked (the failures skipped past,
 * plus the one that finally passed) is kept, so the check's outcome is
 * still stored for each one actually evaluated — just not for candidates
 * ranking never needed to look at.
 */
export function checkCandidateAvailability(ranked: Candidate[]): CheckedCandidate[] {
  const checked: CheckedCandidate[] = [];
  for (let rank = 0; rank < ranked.length; rank += 1) {
    const priceConfirmed = isRateStillAvailable(rank, ranked.length);
    checked.push({ ...ranked[rank], priceConfirmed });
    if (priceConfirmed) break;
  }
  return checked;
}

/**
 * Re-runs both slots against a fresh, simulated price/availability check —
 * meant to be called only once the primary booking attempt has actually
 * failed, immediately before the alternatives are shown. Slot 1/2 are still
 * whatever the existing ranking already determined; this only decides
 * whether that top-ranked candidate (or, if it fails, the next one down)
 * gets presented. The pre-attempt `recommendations` from
 * `buildRecommendations()` are never revalidated — checking availability
 * that far ahead of the attempt would just reintroduce the same staleness
 * this is meant to avoid.
 */
export function confirmRecommendations(
  allRooms: Room[],
  selectedRoomId: string,
  selectedRate: RateOption
): { recommendations: Recommendations; audit: RevalidationAudit } {
  const selectedRoom = allRooms.find((r) => r.roomId === selectedRoomId);
  if (!selectedRoom) {
    return {
      recommendations: { closestPrice: null, sameRoomUpsell: null },
      audit: { closestPrice: [], sameRoomUpsell: [] },
    };
  }

  const closestPriceChecked = checkCandidateAvailability(rankClosestPriceCandidates(allRooms, selectedRoom, selectedRate));
  const sameRoomUpsellChecked = checkCandidateAvailability(rankSameRoomUpsellCandidates(selectedRoom, selectedRate));

  return {
    recommendations: {
      closestPrice: bestConfirmedCandidateToSlot(closestPriceChecked, 'closest-price'),
      sameRoomUpsell: bestConfirmedCandidateToSlot(sameRoomUpsellChecked, 'same-room-upsell'),
    },
    audit: { closestPrice: closestPriceChecked, sameRoomUpsell: sameRoomUpsellChecked },
  };
}

/** Pre-attempt convenience wrapper: just the top-ranked candidate, unchecked (no confirmation has run yet). */
function unratifiedTopCandidateToSlot(ranked: Candidate[], kind: RecommendationSlot['kind']): RecommendationSlot | null {
  const best = ranked[0];
  if (!best) return null;
  return {
    kind,
    room: best.room,
    rate: best.rate,
    tier: best.tier,
    bedCountMatch: best.bedCountMatch,
    isSameFamily: best.isSameFamily,
    priceConfirmedAtRank: 0,
  };
}

/** Picks the best (i.e. first, since the list is already ranked) candidate whose check passed. */
function bestConfirmedCandidateToSlot(checked: CheckedCandidate[], kind: RecommendationSlot['kind']): RecommendationSlot | null {
  const rank = checked.findIndex((c) => c.priceConfirmed);
  if (rank === -1) return null;
  const candidate = checked[rank];
  return {
    kind,
    room: candidate.room,
    rate: candidate.rate,
    tier: candidate.tier,
    bedCountMatch: candidate.bedCountMatch,
    isSameFamily: candidate.isSameFamily,
    priceConfirmedAtRank: rank,
  };
}

function collectCandidates(
  allRooms: Room[],
  selectedRoom: Room,
  bucket: ReturnType<typeof determineBucket>
): Omit<Candidate, 'tier'>[] {
  const candidates: Omit<Candidate, 'tier'>[] = [];

  for (const room of allRooms) {
    if (room.roomId === selectedRoom.roomId) continue;
    // Never recommend a downgrade — the alternative's room type must be the same tier or better.
    if (room.roomTypeTier < selectedRoom.roomTypeTier) continue;
    const rate = getCheapestMatchingRate(room, bucket);
    if (!rate) continue;

    const { isSameFamily } = compareRooms(selectedRoom, room);
    // "Match" means no downgrade in sleeping capacity — same or more beds than the original.
    // A room with strictly fewer beds is the only real bed-count mismatch; more beds is at
    // worst a non-issue and often a plus, so it's never penalized against an exact match.
    const bedCountMatch =
      selectedRoom.totalBeds !== null && room.totalBeds !== null && room.totalBeds >= selectedRoom.totalBeds;

    candidates.push({ room, rate, bedCountMatch, isSameFamily });
  }

  return candidates;
}
