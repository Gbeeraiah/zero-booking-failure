import type { Room, RateOption } from '@/lib/data/types';
import { hotel } from '@/lib/data/hotel';
import { stay } from '@/lib/data/stay';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface ConfirmationCardProps {
  room: Room;
  rate: RateOption;
  confirmationNumber: string;
}

export function ConfirmationCard({ room, rate, confirmationNumber }: ConfirmationCardProps) {
  return (
    <Card className="border-pcln-success-500 bg-pcln-success-50">
      <p className="text-lg font-semibold text-pcln-success-700">Booking confirmed! 🎉</p>
      <p className="mt-1 text-sm text-pcln-success-700">
        A confirmation email with your itinerary and cancellation policy would normally be sent here.
      </p>

      <div className="mt-4 rounded-pcln-md border border-pcln-success-500 bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-pcln-gray-400">Confirmation number</p>
          <span className="font-mono text-sm font-semibold text-pcln-gray-900">{confirmationNumber}</span>
        </div>

        <h3 className="mt-3 font-semibold text-pcln-gray-900">{hotel.name}</h3>
        <p className="text-sm text-pcln-gray-600">{hotel.neighborhoodName}</p>

        <div className="mt-3 grid grid-cols-4 gap-2 rounded-pcln-md bg-pcln-gray-50 p-3 text-center text-sm">
          <div>
            <p className="text-xs uppercase text-pcln-gray-400">Check-in</p>
            <p className="font-semibold text-pcln-gray-900">{stay.checkIn}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-pcln-gray-400">Check-out</p>
            <p className="font-semibold text-pcln-gray-900">{stay.checkOut}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-pcln-gray-400">Nights</p>
            <p className="font-semibold text-pcln-gray-900">{stay.nights}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-pcln-gray-400">Rooms</p>
            <p className="font-semibold text-pcln-gray-900">{stay.rooms}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div>
            <p className="font-semibold text-pcln-gray-900">{room.displayName}</p>
            {rate.bedSummary && <p className="text-xs text-pcln-gray-600">{rate.bedSummary}</p>}
            <div className="mt-1 flex gap-2">
              <Badge tone={rate.isRefundable ? 'success' : 'neutral'}>
                {rate.isRefundable ? 'Fully Refundable' : 'Non Refundable'}
              </Badge>
              <Badge tone={rate.hasBreakfast ? 'gold' : 'neutral'}>
                {rate.hasBreakfast ? 'Breakfast included' : 'No breakfast'}
              </Badge>
            </div>
          </div>
          <p className="text-lg font-bold text-pcln-gray-900">
            {rate.currency} {rate.totalPrice.toFixed(2)}
          </p>
        </div>
      </div>
    </Card>
  );
}
