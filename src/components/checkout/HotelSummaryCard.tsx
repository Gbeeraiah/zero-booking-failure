import type { Room, RateOption } from '@/lib/data/types';
import { hotel } from '@/lib/data/hotel';
import { stay } from '@/lib/data/stay';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface HotelSummaryCardProps {
  room: Room;
  rate: RateOption;
}

export function HotelSummaryCard({ room, rate }: HotelSummaryCardProps) {
  return (
    <Card>
      <div className="flex gap-4">
        {room.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={room.imageUrl} alt={room.displayName} className="h-24 w-32 shrink-0 rounded-pcln-md object-cover" />
        )}
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="blue">priceline VIP</Badge>
          </div>
          <h2 className="mt-1 text-lg font-semibold text-pcln-gray-900">{hotel.name}</h2>
          <p className="text-sm text-pcln-gray-600">{hotel.neighborhoodName}</p>
          <Badge tone="success">{hotel.overallGuestRating.toFixed(1)} EXCEPTIONAL · {hotel.starRating}-STAR HOTEL</Badge>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2 rounded-pcln-md bg-pcln-gray-50 p-3 text-center text-sm">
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

      <div className="mt-4">
        <h3 className="font-semibold text-pcln-gray-900">{room.displayName}</h3>
        {rate.bedSummary && <p className="text-sm text-pcln-gray-600">{rate.bedSummary}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone={rate.isRefundable ? 'success' : 'neutral'}>
            {rate.isRefundable ? 'Fully Refundable' : 'Non Refundable'}
          </Badge>
          <Badge tone={rate.hasBreakfast ? 'gold' : 'neutral'}>
            {rate.hasBreakfast ? 'Breakfast included' : 'No breakfast'}
          </Badge>
          <Badge tone="neutral">📶 Free WiFi</Badge>
        </div>
      </div>
    </Card>
  );
}
