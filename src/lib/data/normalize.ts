import type { RateOption, Room } from './types';
import { deriveRoomType, roomTypeTier } from './roomType';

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

// GID's first digit identifies the top-level GDS. For ENET (prefix 5), supplierId
// identifies the underlying supplier behind ENET.
const ENET_SUPPLIER_NAMES: Record<string, string> = {
  '1001': 'Hotelbeds',
  '1002': 'Hotelbeds',
  '2001': 'Getaroom / GAR',
  '2002': 'Getaroom / GAR',
  '3001': 'Agoda SuperAgg',
  '4001': 'WebBeds',
  '4002': 'WebBeds',
  '5001': 'W2M',
  '5002': 'W2M',
  '6001': 'TFN',
};

const GID_PREFIX_NAMES: Record<string, string> = {
  '0': 'None',
  '1': 'Pegasus',
  '2': 'Booking',
  '3': 'Agoda',
  '4': 'Worldspan',
  '6': 'Tourico',
  '7': 'Hotelbeds',
};

function deriveGdsName(gid: unknown, supplierId: unknown): string | null {
  if (gid === undefined || gid === null) return null;
  const prefix = String(gid)[0];
  if (prefix === '5') {
    const supplierKey = supplierId === undefined || supplierId === null ? '' : String(supplierId);
    const enetSupplier = ENET_SUPPLIER_NAMES[supplierKey];
    return enetSupplier ? `ENET → ${enetSupplier}` : 'ENET';
  }
  return GID_PREFIX_NAMES[prefix] ?? null;
}

function withAgencyTag(supplierName: string, targetProgramCode: unknown): string {
  return String(targetProgramCode ?? '').toUpperCase() === 'AGENCY' ? `${supplierName} AGENCY` : supplierName;
}

function summarizeBenefits(rateFeatures: any): string[] {
  const benefits: any[] = rateFeatures?.benefits ?? [];

  const names = new Set<string>();
  for (const benefit of benefits) {
    const name = String(benefit?.name ?? '').trim();
    if (name) names.add(name);
  }

  return Array.from(names);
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
      const totalPrice = parsePrice(
        originalRate?.grandTotal ??
          originalRate?.nightlyRateIncludingTaxesAndFees ??
          originalRate?.price?.pay_now?.total?.charge?.amount ??
          originalRate?.price?.pay_later?.total?.charge?.amount
      );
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
      const priceExcludingTax = parsePrice(originalRate?.grandTotalExcludingTax);

      rates.push({
        priceKey: originalRate?.priceKey ?? `${rawRoom?.roomId}-${rates.length}`,
        supplier: withAgencyTag(
          deriveGdsName(originalRate?.gid, originalRate?.supplierId) ?? 'UNKNOWN',
          originalRate?.targetProgramCode
        ),
        isRefundable: Boolean(originalRate?.cancellationPolicy?.freeRefundableFlag),
        hasBreakfast: hasBreakfastFeature(originalRate?.roomRateFeatures),
        totalPrice,
        // Real payloads carry a distinct pre-tax nightly rate; for a 1-night stay this
        // is equivalent to the pre-tax total, which fixtures lacking the raw field do carry.
        averageNightlyRate: parsePrice(originalRate?.averageNightlyRate) ?? priceExcludingTax,
        priceExcludingTax,
        strikeThroughPrice: parsePrice(originalRate?.grandTotalStrikeThroughPrice),
        savingsPct: parseInteger(originalRate?.savingsPct),
        currency: originalRate?.currencyCode ?? 'USD',
        maxOccupancy: parseInteger(originalRate?.maxOccupancy),
        pricedOccupancy:
          parseInteger(originalRate?.alternate_info?.priced_room_occupancy) ||
          parseInteger(originalRate?.pricedOccupancy) ||
          Math.min(2, parseInteger(originalRate?.maxOccupancy) ?? 2),
        totalBeds,
        bedSummary,
        cancellationText:
          originalRate?.cancellationPolicy?.text ?? originalRate?.alternate_info?.cancellation_policy_category ?? null,
        benefits: summarizeBenefits(originalRate?.roomRateFeatures),
        payWhenYouStayFlag: Boolean(originalRate?.payWhenYouStayFlag),
        roomType: originalRate?.roomRateFeatures?.roomType ?? null,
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
    const displayName = rawRoom?.roomDisplayName ?? '';
    const roomType = deriveRoomType(rates.map((r) => r.roomType), displayName);
    return {
      roomId: String(rawRoom?.roomId ?? ''),
      displayName,
      description: stripHtml(rawRoom?.longDescription),
      roomSize: parseInteger(rawRoom?.roomSize),
      imageUrl: rawRoom?.images?.[0]?.imageUrl ?? null,
      familyId: deriveFamilyId(rates),
      totalBeds: mostFrequent(rates.map((r) => r.totalBeds)),
      roomType,
      roomTypeTier: roomTypeTier(roomType),
      rates,
    } satisfies Room;
  });
}
