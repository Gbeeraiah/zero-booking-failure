import type { RateOption, Recommendations, RecommendationSlot, Room } from '@/lib/data/types';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { explainRecommendation } from '@/lib/basket/explain';

interface ComparisonModalProps {
  open: boolean;
  failureMessage: string;
  originalRoom: Room;
  originalRate: RateOption;
  recommendations: Recommendations;
  onChoose: (slot: RecommendationSlot) => void;
  onCancel: () => void;
}

export function ComparisonModal({
  open,
  failureMessage,
  originalRoom,
  originalRate,
  recommendations,
  onChoose,
  onCancel,
}: ComparisonModalProps) {
  const slots = [recommendations.closestPrice, recommendations.sameRoomUpsell].filter(
    (slot): slot is RecommendationSlot => slot !== null
  );

  return (
    <Modal open={open} onClose={onCancel} size="lg">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          ⚠️
        </span>
        <div>
          <h2 className="text-lg font-semibold text-pcln-gray-900">We couldn&apos;t complete this booking</h2>
          <p className="mt-1 text-sm text-pcln-gray-600">{failureMessage}</p>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className="grid min-w-[420px] gap-3" style={{ gridTemplateColumns: `1fr ${slots.map(() => '1fr').join(' ')}` }}>
          <ComparisonColumn
            heading="Your original pick"
            room={originalRoom}
            rate={originalRate}
            unavailable
          />
          {slots.map((slot) => (
            <ComparisonColumn
              key={slot.rate.priceKey}
              heading={slot.kind === 'same-room-upsell' ? 'Same room, different rate' : 'Closest match'}
              room={slot.room}
              rate={slot.rate}
              highlight={slot.kind === 'closest-price'}
              reasons={explainRecommendation({ rate: originalRate }, slot)}
              originalRate={originalRate}
              onChoose={() => onChoose(slot)}
            />
          ))}
        </div>
      </div>

      {slots.length === 0 && (
        <p className="mt-4 text-sm text-pcln-gray-400">No alternative rooms are available for this selection right now.</p>
      )}

      <div className="mt-5 flex justify-end">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}

interface ComparisonColumnProps {
  heading: string;
  room: Room;
  rate: RateOption;
  unavailable?: boolean;
  highlight?: boolean;
  reasons?: string[];
  originalRate?: RateOption;
  onChoose?: () => void;
}

function ComparisonColumn({
  heading,
  room,
  rate,
  unavailable,
  highlight,
  reasons,
  originalRate,
  onChoose,
}: ComparisonColumnProps) {
  return (
    <div
      className={`rounded-pcln-md border p-3 text-sm ${
        highlight ? 'border-pcln-blue-500' : 'border-pcln-gray-200'
      } ${unavailable ? 'opacity-60' : ''}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-pcln-gray-400">{heading}</p>
      {unavailable && <Badge tone="error">Sold out</Badge>}
      <h4 className="mt-1 font-semibold text-pcln-gray-900">{room.displayName}</h4>
      {rate.bedSummary && <p className="text-xs text-pcln-gray-600">{rate.bedSummary}</p>}

      <div className="mt-2 flex flex-wrap gap-1">
        <Badge tone={rate.isRefundable ? 'success' : 'neutral'}>
          {rate.isRefundable ? 'Fully Refundable' : 'Non Refundable'}
        </Badge>
        <Badge tone={rate.hasBreakfast ? 'gold' : 'neutral'}>{rate.hasBreakfast ? 'Breakfast' : 'No breakfast'}</Badge>
      </div>

      <p className="mt-2 text-lg font-bold text-pcln-gray-900">${rate.totalPrice.toFixed(2)}</p>

      {reasons && (
        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-pcln-gray-600">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      {originalRate && <DifferenceList original={originalRate} alt={rate} />}

      {onChoose && (
        <Button className="mt-3 w-full" onClick={onChoose}>
          Book this instead
        </Button>
      )}
    </div>
  );
}

function normalizeBedSummary(bedSummary: string): string {
  // "1 King + 1 Sofabed" and "1 Sofabed + 1 King" describe the same bedding — compare as a sorted set of parts.
  return bedSummary
    .split('+')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join('+');
}

function DifferenceList({ original, alt }: { original: RateOption; alt: RateOption }) {
  const beddingChanged = normalizeBedSummary(original.bedSummary) !== normalizeBedSummary(alt.bedSummary);
  const cancellationChanged = original.isRefundable !== alt.isRefundable || original.cancellationText !== alt.cancellationText;
  const occupancyChanged = original.maxOccupancy !== alt.maxOccupancy || original.pricedOccupancy !== alt.pricedOccupancy;
  const paymentTimingChanged = original.payWhenYouStayFlag !== alt.payWhenYouStayFlag;

  const originalBenefits = new Set(original.benefits);
  const altBenefits = new Set(alt.benefits);
  const addedBenefits = alt.benefits.filter((b) => !originalBenefits.has(b));
  const removedBenefits = original.benefits.filter((b) => !altBenefits.has(b));
  const benefitsChanged = addedBenefits.length > 0 || removedBenefits.length > 0;

  if (!beddingChanged && !cancellationChanged && !occupancyChanged && !benefitsChanged && !paymentTimingChanged) {
    return null;
  }

  return (
    <div className="mt-2 space-y-1.5 rounded-pcln-md bg-pcln-gray-50 p-2 text-xs">
      {beddingChanged && (
        <div>
          <p className="font-semibold text-pcln-gray-700">Bedding</p>
          <p className="text-pcln-gray-500 line-through">{original.bedSummary || '—'}</p>
          <p className="font-medium text-pcln-blue-700">{alt.bedSummary || '—'}</p>
        </div>
      )}

      {occupancyChanged && (
        <div>
          <p className="font-semibold text-pcln-gray-700">Occupancy</p>
          <p className="text-pcln-gray-500 line-through">
            Sleeps {original.maxOccupancy ?? '—'} (priced for {original.pricedOccupancy ?? '—'})
          </p>
          <p className="font-medium text-pcln-blue-700">
            Sleeps {alt.maxOccupancy ?? '—'} (priced for {alt.pricedOccupancy ?? '—'})
          </p>
        </div>
      )}

      {cancellationChanged && (
        <div>
          <p className="font-semibold text-pcln-gray-700">Cancellation policy</p>
          <p className="text-pcln-gray-500 line-through">{original.cancellationText || (original.isRefundable ? 'Refundable' : 'Non-refundable')}</p>
          <p className="font-medium text-pcln-blue-700">{alt.cancellationText || (alt.isRefundable ? 'Refundable' : 'Non-refundable')}</p>
        </div>
      )}

      {paymentTimingChanged && (
        <div>
          <p className="font-semibold text-pcln-gray-700">When you pay</p>
          <p className="text-pcln-gray-500 line-through">
            {original.payWhenYouStayFlag ? 'Pay at the hotel' : 'Pay now'}
          </p>
          <p className="font-medium text-pcln-blue-700">{alt.payWhenYouStayFlag ? 'Pay at the hotel' : 'Pay now'}</p>
        </div>
      )}

      {benefitsChanged && (
        <div>
          <p className="font-semibold text-pcln-gray-700">Benefits</p>
          {addedBenefits.length > 0 && (
            <p className="text-pcln-success-700">+ {addedBenefits.join(', ')}</p>
          )}
          {removedBenefits.length > 0 && (
            <p className="text-pcln-gray-500 line-through">- {removedBenefits.join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
}
