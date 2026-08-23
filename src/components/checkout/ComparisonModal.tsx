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
  onChoose?: () => void;
}

function ComparisonColumn({ heading, room, rate, unavailable, highlight, reasons, onChoose }: ComparisonColumnProps) {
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

      {onChoose && (
        <Button className="mt-3 w-full" onClick={onChoose}>
          Book this instead
        </Button>
      )}
    </div>
  );
}
