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
}

export interface Recommendations {
  closestPrice: RecommendationSlot | null;
  sameRoomUpsell: RecommendationSlot | null;
}
