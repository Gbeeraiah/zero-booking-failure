'use client';

import { useMemo, useState } from 'react';
import { rooms } from '@/lib/data/hotel';
import { buildRecommendations } from '@/lib/basket/recommend';
import type { RateOption, RecommendationSlot, Room } from '@/lib/data/types';

interface BasketRow {
  room: Room;
  rate: RateOption;
  closestPrice: RecommendationSlot | null;
  sameRoomUpsell: RecommendationSlot | null;
}

function buildAllRows(): BasketRow[] {
  const rows: BasketRow[] = [];
  for (const room of rooms) {
    for (const rate of room.rates) {
      const recommendations = buildRecommendations(rooms, room.roomId, rate);
      rows.push({
        room,
        rate,
        closestPrice: recommendations.closestPrice,
        sameRoomUpsell: recommendations.sameRoomUpsell,
      });
    }
  }
  return rows;
}

function RateFinancials({ rate }: { rate: RateOption }) {
  return (
    <p className="text-pcln-gray-400">
      grandTotal: ${rate.totalPrice.toFixed(2)} · averageNightlyRate:{' '}
      {rate.averageNightlyRate !== null ? `$${rate.averageNightlyRate.toFixed(2)}` : '—'} · maxOccupancy:{' '}
      {rate.maxOccupancy ?? '—'} · pricedOccupancy: {rate.pricedOccupancy ?? '—'}
    </p>
  );
}

function SlotCell({ slot }: { slot: RecommendationSlot | null }) {
  if (!slot) {
    return <span className="text-pcln-gray-400">— none —</span>;
  }
  return (
    <div>
      <p className="font-semibold text-pcln-gray-900">{slot.room.displayName}</p>
      <p className="text-pcln-gray-500">
        ${slot.rate.totalPrice.toFixed(2)} · {slot.rate.isRefundable ? 'Refundable' : 'Non-refundable'} ·{' '}
        {slot.rate.hasBreakfast ? 'Breakfast' : 'No breakfast'}
      </p>
      <p className="text-pcln-gray-400">
        {slot.rate.bedSummary || '—'} · tier={slot.tier} · beds{slot.bedCountMatch ? '≥' : '<'}original ·{' '}
        {slot.isSameFamily ? 'sameMasterroomId' : 'differentMasterroomId'}
      </p>
      <p className="text-pcln-gray-400">
        roomType: {slot.room.roomType ?? '—'} (tier {slot.room.roomTypeTier})
      </p>
      <p className="text-pcln-gray-400">gdsName: {slot.rate.supplier}</p>
      <RateFinancials rate={slot.rate} />
    </div>
  );
}

export function BasketDebugPanel() {
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => (open ? buildAllRows() : []), [open]);

  return (
    <div className="fixed bottom-16 right-4 z-50 font-mono text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-pcln-md bg-pcln-blue-700 px-3 py-2 text-white shadow-lg"
      >
        {open ? 'Hide' : 'Show'} basket view
      </button>

      {open && (
        <div className="mt-2 max-h-[70vh] w-[720px] overflow-y-auto rounded-pcln-md border border-pcln-gray-200 bg-white p-3 shadow-lg">
          <p className="mb-1 text-sm font-semibold text-pcln-gray-900">Basket view</p>
          <p className="mb-2 text-pcln-gray-400">
            Internal QA view — every rate on the Details page mapped to the alternates it would surface on a
            booking failure. Not shown to customers.
          </p>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-pcln-gray-200 text-pcln-gray-400">
                <th className="py-1 pr-2 align-bottom">Room / rate (would-be original pick)</th>
                <th className="py-1 pr-2 align-bottom">Slot 1 — closest price</th>
                <th className="py-1 align-bottom">Slot 2 — same room upsell</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.rate.priceKey} className="border-b border-pcln-gray-100 align-top">
                  <td className="py-2 pr-2">
                    <p className="font-semibold text-pcln-gray-900">{row.room.displayName}</p>
                    <p className="text-pcln-gray-500">
                      ${row.rate.totalPrice.toFixed(2)} · {row.rate.isRefundable ? 'Refundable' : 'Non-refundable'} ·{' '}
                      {row.rate.hasBreakfast ? 'Breakfast' : 'No breakfast'}
                    </p>
                    <p className="text-pcln-gray-400">
                      {row.rate.bedSummary || '—'} · sleeps {row.rate.maxOccupancy ?? '—'}
                    </p>
                    <p className="text-pcln-gray-400">gdsName: {row.rate.supplier}</p>
                    <p className="text-pcln-gray-400">
                      roomType: {row.room.roomType ?? '—'} (tier {row.room.roomTypeTier})
                    </p>
                    <RateFinancials rate={row.rate} />
                  </td>
                  <td className="py-2 pr-2">
                    <SlotCell slot={row.closestPrice} />
                  </td>
                  <td className="py-2">
                    <SlotCell slot={row.sameRoomUpsell} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
