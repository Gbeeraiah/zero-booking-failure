import type { Bucket, RateOption, Room } from '@/lib/data/types';

/** Determine which of the 4 refundable x breakfast buckets a rate falls into. */
export function determineBucket(rate: RateOption): Bucket {
  if (rate.isRefundable && rate.hasBreakfast) return 'refundable-breakfast';
  if (rate.isRefundable && !rate.hasBreakfast) return 'refundable-no-breakfast';
  if (!rate.isRefundable && rate.hasBreakfast) return 'nonrefundable-breakfast';
  return 'nonrefundable-no-breakfast';
}

/** Same breakfast component, opposite refundable component — used for the fallback tier. */
export function flipRefundability(bucket: Bucket): Bucket {
  switch (bucket) {
    case 'refundable-breakfast':
      return 'nonrefundable-breakfast';
    case 'refundable-no-breakfast':
      return 'nonrefundable-no-breakfast';
    case 'nonrefundable-breakfast':
      return 'refundable-breakfast';
    case 'nonrefundable-no-breakfast':
      return 'refundable-no-breakfast';
  }
}

export function getCheapestMatchingRate(room: Room, bucket: Bucket): RateOption | null {
  const matches = room.rates.filter((rate) => determineBucket(rate) === bucket);
  if (matches.length === 0) return null;
  return matches.reduce((cheapest, rate) => (rate.totalPrice < cheapest.totalPrice ? rate : cheapest));
}
