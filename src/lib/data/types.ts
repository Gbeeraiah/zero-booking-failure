export type Bucket =
  | 'refundable-breakfast'
  | 'refundable-no-breakfast'
  | 'nonrefundable-breakfast'
  | 'nonrefundable-no-breakfast';

export interface RateOption {
  priceKey: string;
  supplier: string;
  isRefundable: boolean;
  hasBreakfast: boolean;
  totalPrice: number;
  averageNightlyRate: number | null;
  priceExcludingTax: number | null;
  strikeThroughPrice: number | null;
  savingsPct: number | null;
  currency: string;
  maxOccupancy: number | null;
  pricedOccupancy: number | null;
  totalBeds: number | null;
  bedSummary: string;
  cancellationText: string | null;
  benefits: string[];
  payWhenYouStayFlag: boolean;
  roomType: string | null;
  masterRoomId: string | null;
  pclnMasterRoomId: string | null;
  raw: unknown;
}

export interface Room {
  roomId: string;
  displayName: string;
  description: string;
  roomSize: number | null;
  imageUrl: string | null;
  familyId: string | null;
  totalBeds: number | null;
  roomType: string | null;
  roomTypeTier: number;
  rates: RateOption[];
}

/** A single recommended alternative shown in the recovery comparison. */
export interface RecommendationSlot {
  kind: 'closest-price' | 'same-room-upsell';
  room: Room;
  rate: RateOption;
  /** Whether this came from the exact bucket or the flipped-refundability fallback tier. */
  tier: 'primary' | 'secondary';
  bedCountMatch: boolean;
  isSameFamily: boolean;
  /**
   * Index into the ranked candidate list this slot ended up at. 0 means the
   * top-ranked candidate confirmed on the first check; a higher number means
   * that many higher-ranked candidates failed their price/availability
   * re-check and this is the first one that passed. Only meaningful once
   * `confirmRecommendations()` has run — the pre-attempt picks from
   * `buildRecommendations()` always report 0 since no check has happened yet.
   */
  priceConfirmedAtRank: number;
}

export interface Recommendations {
  closestPrice: RecommendationSlot | null;
  sameRoomUpsell: RecommendationSlot | null;
}

/**
 * One ranked candidate for a recommendation slot, together with the result
 * of its own price/availability re-check. Every candidate in a slot's
 * ranked list gets one of these — not just whichever one ends up presented
 * to the customer — so the check's outcome is stored for every alternate
 * rate in the basket, not just the winner.
 */
export interface CheckedCandidate {
  room: Room;
  rate: RateOption;
  tier: 'primary' | 'secondary';
  bedCountMatch: boolean;
  isSameFamily: boolean;
  priceConfirmed: boolean;
}

/** The full per-candidate confirmation results for both slots, produced by `confirmRecommendations()`. */
export interface RevalidationAudit {
  closestPrice: CheckedCandidate[];
  sameRoomUpsell: CheckedCandidate[];
}
