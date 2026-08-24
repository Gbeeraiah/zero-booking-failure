// Room-type "quality tier", used to make sure a recommended alternative is never a
// downgrade from the room the customer originally picked.
const ROOM_TYPE_TIERS: Record<string, number> = {
  ROOM: 0,
  SUITE: 1,
  'ONE BEDROOM SUITE': 1,
  'EXECUTIVE SUITE': 2,
  'CORNER SUITE': 2,
  'LUXURY SUITE': 3,
  'LUXURY CORNER SUITE': 3,
};

const DEFAULT_TIER = 1; // most rooms in this hotel are some kind of suite

/** Best-effort room-type label when the raw payload doesn't carry roomRateFeatures.roomType. */
function inferRoomTypeFromName(displayName: string): string {
  const name = displayName.toUpperCase();
  if (name.includes('LUXURY') && name.includes('CORNER')) return 'LUXURY CORNER SUITE';
  if (name.includes('LUXURY')) return 'LUXURY SUITE';
  if (name.includes('CORNER')) return 'CORNER SUITE';
  if (name.includes('EXECUTIVE')) return 'EXECUTIVE SUITE';
  if (name.includes('SUITE')) return 'SUITE';
  return 'ROOM';
}

export function deriveRoomType(rateRoomTypes: (string | null)[], displayName: string): string {
  const realValue = rateRoomTypes.find((value) => value !== null && value !== '');
  return (realValue ?? inferRoomTypeFromName(displayName)).toUpperCase();
}

export function roomTypeTier(roomType: string | null): number {
  if (!roomType) return DEFAULT_TIER;
  return ROOM_TYPE_TIERS[roomType] ?? DEFAULT_TIER;
}
