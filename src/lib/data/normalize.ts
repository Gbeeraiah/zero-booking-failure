import type { RateOption, Room } from './types';

function stripHtml(text: string | undefined | null): string {
  if (!text) return '';
  return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parsePrice(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const cleaned = String(value).replace(/[^0-9.]/g, '');
  if (cleaned === '') return null;
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) ? numeric : null;
}

function parseInteger(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.round(numeric) : null;
}

function hasBreakfastFeature(rateFeatures: any): boolean {
  const benefits: any[] = rateFeatures?.benefits ?? [];
  const amenities: any[] = rateFeatures?.amenities ?? [];
  const benefitMatch = benefits.some(
    (b) => b?.code === '74B' || /breakfast/i.test(b?.name ?? '')
  );
  if (benefitMatch) return true;
  return amenities.some((a) => /free breakfast/i.test(String(a)));
}

function summarizeBedding(beddingList: any[]): { totalBeds: number | null; bedSummary: string } {
  if (!Array.isArray(beddingList) || beddingList.length === 0) {
    return { totalBeds: null, bedSummary: '' };
  }

  let totalBeds = 0;
  const parts: string[] = [];
  for (const entry of beddingList) {
    const count = parseInteger(entry?.bedCount) ?? 0;
    totalBeds += count;
    const type = String(entry?.bedType ?? '').trim();
    if (type) {
      // Some sources already provide a human-readable phrase (e.g. "1 King bed(s)").
      parts.push(/\d/.test(type) ? type : `${count} ${type.charAt(0) + type.slice(1).toLowerCase()}${count === 1 ? '' : 's'}`);
    }
  }

  return { totalBeds: totalBeds || null, bedSummary: parts.join(' + ') };
}

function normalizeRoomRates(rawRoom: any): RateOption[] {
  const rates: RateOption[] = [];
  const displayableRates: any[] = rawRoom?.displayableRates ?? [];

  for (const displayableRate of displayableRates) {
    const originalRates: any[] = displayableRate?.originalRates ?? [];
    for (const originalRate of originalRates) {
      const totalPrice = parsePrice(originalRate?.grandTotal ?? originalRate?.nightlyRateIncludingTaxesAndFees);
      if (totalPrice === null) {
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.warn(
            `[normalizeHotel] Dropping unparsable rate for room ${rawRoom?.roomId}: priceKey=${originalRate?.priceKey}`
          );
        }
        continue;
      }

      const { totalBeds, bedSummary } = summarizeBedding(originalRate?.roomRateFeatures?.beddingList);

      rates.push({
        priceKey: originalRate?.priceKey ?? `${rawRoom?.roomId}-${rates.length}`,
        supplier: originalRate?.gdsName ?? rawRoom?.roomDisplaySource ?? 'UNKNOWN',
        isRefundable: Boolean(originalRate?.cancellationPolicy?.freeRefundableFlag),
        hasBreakfast: hasBreakfastFeature(originalRate?.roomRateFeatures),
        totalPrice,
        priceExcludingTax: parsePrice(originalRate?.grandTotalExcludingTax),
        strikeThroughPrice: parsePrice(originalRate?.grandTotalStrikeThroughPrice),
        savingsPct: parseInteger(originalRate?.savingsPct),
        currency: originalRate?.currencyCode ?? 'USD',
        maxOccupancy: parseInteger(originalRate?.maxOccupancy),
        totalBeds,
        bedSummary,
        masterRoomId: originalRate?.masterRoomId ?? null,
        pclnMasterRoomId: originalRate?.pclnMasterRoomId ?? null,
        raw: originalRate,
      });
    }
  }

  return rates;
}

function mostFrequent<T>(values: (T | null)[]): T | null {
  const counts = new Map<T, number>();
  for (const value of values) {
    if (value === null || value === undefined) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  let best: T | null = null;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

function deriveFamilyId(rates: RateOption[]): string | null {
  const pclnFamily = mostFrequent(rates.map((r) => r.pclnMasterRoomId));
  if (pclnFamily) return pclnFamily;
  return mostFrequent(rates.map((r) => r.masterRoomId));
}

/** Parses the raw hotel-details payload into a clean, internal Room[] model. */
export function normalizeHotel(raw: any): Room[] {
  const rawRooms: any[] = raw?.hotel?.rooms ?? [];

  return rawRooms.map((rawRoom) => {
    const rates = normalizeRoomRates(rawRoom);
    return {
      roomId: String(rawRoom?.roomId ?? ''),
      displayName: rawRoom?.roomDisplayName ?? '',
      description: stripHtml(rawRoom?.longDescription),
      roomSize: parseInteger(rawRoom?.roomSize),
      imageUrl: rawRoom?.images?.[0]?.imageUrl ?? null,
      familyId: deriveFamilyId(rates),
      totalBeds: mostFrequent(rates.map((r) => r.totalBeds)),
      rates,
    } satisfies Room;
  });
}
