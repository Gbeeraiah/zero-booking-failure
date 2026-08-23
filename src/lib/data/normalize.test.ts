import { describe, expect, it } from 'vitest';
import { normalizeHotel } from './normalize';

function rawRoom(overrides: Record<string, unknown>) {
  return {
    roomId: 'room-1',
    roomDisplaySource: 'ENET',
    roomDisplayName: 'Test Room',
    longDescription: 'A <b>nice</b> room',
    ...overrides,
  };
}

function rawRate(overrides: Record<string, unknown>) {
  return {
    priceKey: 'pk-1',
    gdsName: 'ENET',
    grandTotal: '200.00',
    currencyCode: 'USD',
    cancellationPolicy: { freeRefundableFlag: false },
    roomRateFeatures: { amenities: [], benefits: [] },
    masterRoomId: 'room-1',
    pclnMasterRoomId: 'FAM-1',
    ...overrides,
  };
}

describe('normalizeHotel', () => {
  it('strips HTML from the description', () => {
    const raw = { hotel: { rooms: [rawRoom({})] } };
    const [room] = normalizeHotel(raw);
    expect(room.description).toBe('A nice room');
  });

  it('produces an empty rates array for a room with no displayableRates', () => {
    const raw = { hotel: { rooms: [rawRoom({ roomId: 'no-rates' })] } };
    const [room] = normalizeHotel(raw);
    expect(room.rates).toEqual([]);
    expect(room.familyId).toBeNull();
  });

  it('derives isRefundable, hasBreakfast, and totalPrice from a valid rate', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            displayableRates: [
              {
                originalRates: [
                  rawRate({
                    cancellationPolicy: { freeRefundableFlag: true },
                    roomRateFeatures: { amenities: [], benefits: [{ code: '74B', name: 'Breakfast included' }] },
                    grandTotal: '345.67',
                  }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.rates).toHaveLength(1);
    expect(room.rates[0].isRefundable).toBe(true);
    expect(room.rates[0].hasBreakfast).toBe(true);
    expect(room.rates[0].totalPrice).toBe(345.67);
  });

  it('detects breakfast via the amenities array when benefits do not carry it', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            displayableRates: [
              {
                originalRates: [
                  rawRate({
                    roomRateFeatures: { amenities: ['FREE BREAKFAST', 'FREE WIFI'], benefits: [] },
                  }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.rates[0].hasBreakfast).toBe(true);
  });

  it('drops rates whose price cannot be parsed instead of throwing', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            displayableRates: [
              {
                originalRates: [
                  rawRate({ priceKey: 'bad-price', grandTotal: 'N/A' }),
                  rawRate({ priceKey: 'good-price', grandTotal: '150.00' }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.rates).toHaveLength(1);
    expect(room.rates[0].priceKey).toBe('good-price');
  });

  it('derives familyId as the most frequent pclnMasterRoomId across a room\'s rates', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            displayableRates: [
              {
                originalRates: [
                  rawRate({ pclnMasterRoomId: 'FAM-A' }),
                  rawRate({ pclnMasterRoomId: 'FAM-A' }),
                  rawRate({ pclnMasterRoomId: 'FAM-B' }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.familyId).toBe('FAM-A');
  });

  it('groups two different rooms under the same familyId when they share pclnMasterRoomId', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            roomId: 'room-a',
            displayableRates: [{ originalRates: [rawRate({ pclnMasterRoomId: 'SHARED-FAM' })] }],
          }),
          rawRoom({
            roomId: 'room-b',
            displayableRates: [{ originalRates: [rawRate({ pclnMasterRoomId: 'SHARED-FAM' })] }],
          }),
        ],
      },
    };

    const [roomA, roomB] = normalizeHotel(raw);
    expect(roomA.familyId).toBe('SHARED-FAM');
    expect(roomB.familyId).toBe('SHARED-FAM');
  });

  it('parses the room image, size, and VIP strike-through pricing fields', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            roomSize: 431,
            images: [{ imageUrl: 'https://example.com/room.jpg' }],
            displayableRates: [
              {
                originalRates: [
                  rawRate({
                    grandTotalStrikeThroughPrice: '1375.73',
                    savingsPct: '31.0',
                    grandTotalExcludingTax: '851.67',
                    maxOccupancy: 2,
                  }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.roomSize).toBe(431);
    expect(room.imageUrl).toBe('https://example.com/room.jpg');
    expect(room.rates[0].strikeThroughPrice).toBe(1375.73);
    expect(room.rates[0].savingsPct).toBe(31);
    expect(room.rates[0].priceExcludingTax).toBe(851.67);
    expect(room.rates[0].maxOccupancy).toBe(2);
  });

  it('sums bed counts across the bedding list into totalBeds and a bedSummary', () => {
    const raw = {
      hotel: {
        rooms: [
          rawRoom({
            displayableRates: [
              {
                originalRates: [
                  rawRate({
                    roomRateFeatures: {
                      amenities: [],
                      benefits: [],
                      beddingList: [
                        { bedCount: 2, bedType: 'DOUBLE' },
                        { bedCount: 1, bedType: 'SOFABED' },
                      ],
                    },
                  }),
                ],
              },
            ],
          }),
        ],
      },
    };

    const [room] = normalizeHotel(raw);
    expect(room.rates[0].totalBeds).toBe(3);
    expect(room.totalBeds).toBe(3);
    expect(room.rates[0].bedSummary).toContain('Double');
    expect(room.rates[0].bedSummary).toContain('Sofabed');
  });
});
