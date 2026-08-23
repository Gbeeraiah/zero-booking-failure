export type BookingFailureReason = 'INVENTORY_UNAVAILABLE';

export type BookingResult =
  | { success: true }
  | { success: false; reason: BookingFailureReason; message: string };

const FAILURE_MESSAGES: Record<BookingFailureReason, string> = {
  INVENTORY_UNAVAILABLE: 'This room is no longer available at the selected rate.',
};

/**
 * Deterministic mock checkout: the first attempt always fails with an
 * inventory-unavailable error; every attempt after that succeeds,
 * regardless of which room/rate is currently selected.
 */
export async function simulateBooking(attemptNumber: number): Promise<BookingResult> {
  await new Promise((resolve) => setTimeout(resolve, 1500));

  if (attemptNumber <= 1) {
    const reason: BookingFailureReason = 'INVENTORY_UNAVAILABLE';
    return { success: false, reason, message: FAILURE_MESSAGES[reason] };
  }

  return { success: true };
}
