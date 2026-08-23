'use client';

import { useRouter } from 'next/navigation';
import { hotelName, rooms, hotel } from '@/lib/data/hotel';
import type { RateOption } from '@/lib/data/types';
import { RoomCard } from '@/components/room/RoomCard';
import { Badge } from '@/components/ui/Badge';
import { useBooking } from '@/context/booking-context';

export function DetailsClient() {
  const router = useRouter();
  const { selectRate } = useBooking();

  function handleBookRate(roomId: string, rate: RateOption) {
    selectRate(roomId, rate);
    router.push('/checkout');
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      {hotel.heroImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={hotel.heroImageUrl}
          alt={hotelName}
          className="h-56 w-full rounded-pcln-lg object-cover"
          loading="lazy"
        />
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold text-pcln-gray-900">{hotelName}</h1>
        <Badge tone="blue">{hotel.starRating}-STAR HOTEL</Badge>
        <Badge tone="success">{hotel.overallGuestRating.toFixed(1)} EXCEPTIONAL</Badge>
      </div>
      <p className="text-sm text-pcln-gray-600">{hotel.neighborhoodName}</p>
      <p className="mt-1 text-sm text-pcln-gray-600">Choose a room and rate to continue.</p>

      <div className="mt-6 space-y-4">
        {rooms.map((room) => (
          <RoomCard key={room.roomId} room={room} onBookRate={(rate) => handleBookRate(room.roomId, rate)} />
        ))}
      </div>
    </main>
  );
}
