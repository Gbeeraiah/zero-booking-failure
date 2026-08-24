import type { RateOption, RecommendationSlot } from '@/lib/data/types';

function formatPriceDelta(selectedPrice: number, altPrice: number, currency: string): string {
  const diff = altPrice - selectedPrice;
  const rounded = Math.round(Math.abs(diff) * 100) / 100;
  if (rounded === 0) return 'Same price';
  const amount = `${currency} ${rounded.toFixed(2)}`;
  return diff < 0 ? `${amount} cheaper` : `${amount} more`;
}

/**
 * Builds the ordered "why we picked this" bullet list, following the
 * strict factor order: room name/family -> description -> refundable
 * status -> breakfast -> price.
 */
export function explainRecommendation(selected: { rate: RateOption }, alt: RecommendationSlot): string[] {
  const bullets: string[] = [];

  if (alt.kind === 'same-room-upsell') {
    bullets.push('Exact same room');
  } else if (alt.isSameFamily) {
    bullets.push('Same room');
  } else if (alt.bedCountMatch) {
    const altBeds = alt.rate.totalBeds;
    const selectedBeds = selected.rate.totalBeds;
    bullets.push(
      altBeds !== null && selectedBeds !== null && altBeds > selectedBeds ? 'More beds than your selection' : 'Same number of beds'
    );
  } else {
    bullets.push('Closest available match');
  }

  if (alt.tier === 'primary') {
    bullets.push(selected.rate.isRefundable ? 'Free cancellation, same as your selection' : 'Non-refundable, same as your selection');
  } else {
    bullets.push(
      selected.rate.isRefundable
        ? 'Switched to non-refundable (no exact refundable match was available)'
        : 'Switched to flexible/refundable cancellation (no exact non-refundable match was available)'
    );
  }

  bullets.push(alt.rate.hasBreakfast ? 'Includes breakfast' : 'No breakfast included');

  bullets.push(formatPriceDelta(selected.rate.totalPrice, alt.rate.totalPrice, alt.rate.currency));

  return bullets;
}
