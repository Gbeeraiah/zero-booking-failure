import raw from '@/lib/fixtures/conrad-ny-520702.json';
import { normalizeHotel } from './normalize';

const rawHotel = (raw as any)?.hotel ?? {};

export const hotelId: string = rawHotel.hotelId ?? '';
export const hotelName: string = rawHotel.name ?? '';

export const hotel = {
  hotelId,
  name: hotelName,
  heroImageUrl: rawHotel.heroImageUrl ?? null,
  starRating: rawHotel.starRating ?? null,
  overallGuestRating: rawHotel.overallGuestRating ?? 0,
  totalReviewCount: rawHotel.totalReviewCount ?? 0,
  neighborhoodName: rawHotel.location?.neighborhoodName ?? '',
  cityName: rawHotel.location?.address?.cityName ?? '',
  provinceCode: rawHotel.location?.address?.provinceCode ?? '',
};

export const rooms = normalizeHotel(raw);
