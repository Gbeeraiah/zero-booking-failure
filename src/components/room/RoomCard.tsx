'use client';

import { useState } from 'react';
import type { Room, RateOption } from '@/lib/data/types';
import { Card } from '@/components/ui/Card';
import { RateOptionRow } from './RateOptionRow';

const VISIBLE_RATE_COUNT = 2;

interface RoomCardProps {
  room: Room;
  onBookRate: (rate: RateOption) => void;
}

export function RoomCard({ room, onBookRate }: RoomCardProps) {
  const [expanded, setExpanded] = useState(false);
  const visibleRates = expanded ? room.rates : room.rates.slice(0, VISIBLE_RATE_COUNT);
  const hasMore = room.rates.length > VISIBLE_RATE_COUNT;

  return (
    <Card className="overflow-hidden p-0">
      {room.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={room.imageUrl} alt={room.displayName} className="h-48 w-full object-cover" loading="lazy" />
      )}

      <div className="p-4">
        <h3 className="text-lg font-semibold text-pcln-gray-900">{room.displayName}</h3>
        <p className="mt-0.5 text-sm text-pcln-gray-600">
          {[
            room.rates[0]?.maxOccupancy ? `Sleeps ${room.rates[0].maxOccupancy}` : null,
            room.roomSize ? `${room.roomSize} sq ft` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {room.rates[0]?.bedSummary && (
          <p className="mt-1 text-sm text-pcln-gray-600">{room.rates[0].bedSummary}</p>
        )}
        <p className="mt-2 text-sm text-pcln-gray-600">{room.description}</p>
        <p className="mt-2 text-sm">
          <span className="inline-flex items-center gap-1 text-pcln-success-700">📶 Free WiFi</span>
        </p>

        <div className="mt-1">
          {room.rates.length === 0 ? (
            <p className="mt-3 text-sm text-pcln-gray-400">Currently unavailable</p>
          ) : (
            <>
              {visibleRates.map((rate) => (
                <RateOptionRow key={rate.priceKey} rate={rate} onBook={() => onBookRate(rate)} />
              ))}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  className="mt-2 text-sm font-semibold text-pcln-blue-600 hover:underline"
                >
                  {expanded ? 'Show Less ▲' : 'Show More ▼'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
