'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { RateOption, RecommendationSlot, Recommendations, RevalidationAudit } from '@/lib/data/types';
import { buildRecommendations, confirmRecommendations } from '@/lib/basket/recommend';
import { rooms } from '@/lib/data/hotel';
import { simulateBooking, type BookingResult } from '@/lib/booking/mockBooking';
import { createFunnelEvent, logFunnelEvent, type FunnelEvent } from '@/lib/funnel/events';
import { readSessionState, writeSessionState } from '@/lib/storage';

const EMPTY_RECOMMENDATIONS: Recommendations = { closestPrice: null, sameRoomUpsell: null };

interface PersistedState {
  selectedRoomId: string | null;
  selectedRate: RateOption | null;
  recommendations: Recommendations;
  /**
   * Per-candidate price/availability check results for every alternate rate
   * in the basket, from the most recent failed attempt. `null` until a
   * checkout attempt has actually failed at least once.
   */
  revalidationAudit: RevalidationAudit | null;
  checkoutAttemptCount: number;
  activeAlternative: RecommendationSlot | null;
  funnelEvents: FunnelEvent[];
}

interface BookingContextValue extends PersistedState {
  /**
   * False until the initial sessionStorage read completes. Pages must wait
   * for this before deciding "no selection -> redirect", since child
   * effects (e.g. a page's redirect check) fire before this provider's own
   * hydration effect on first mount.
   */
  hydrated: boolean;
  selectRate: (roomId: string, rate: RateOption) => void;
  chooseAlternative: (slot: RecommendationSlot) => void;
  attemptCheckout: () => Promise<BookingResult>;
  resetCheckout: () => void;
  rejectAlternative: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

const INITIAL_STATE: PersistedState = {
  selectedRoomId: null,
  selectedRate: null,
  recommendations: EMPTY_RECOMMENDATIONS,
  revalidationAudit: null,
  checkoutAttemptCount: 0,
  activeAlternative: null,
  funnelEvents: [],
};

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const persisted = readSessionState<PersistedState>();
    if (persisted) setState(persisted);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) writeSessionState(state);
  }, [state, hydrated]);

  const appendEvent = useCallback((event: FunnelEvent) => {
    logFunnelEvent(event);
    setState((prev) => ({ ...prev, funnelEvents: [...prev.funnelEvents, event] }));
  }, []);

  const selectRate = useCallback(
    (roomId: string, rate: RateOption) => {
      const recommendations = buildRecommendations(rooms, roomId, rate);
      setState((prev) => ({
        ...prev,
        selectedRoomId: roomId,
        selectedRate: rate,
        recommendations,
        checkoutAttemptCount: 0,
        activeAlternative: null,
      }));
      appendEvent(createFunnelEvent('RATE_SELECTED', { roomId, priceKey: rate.priceKey }));
      appendEvent(
        createFunnelEvent('RECOMMENDATIONS_BUILT', {
          hasClosestPrice: recommendations.closestPrice !== null,
          hasSameRoomUpsell: recommendations.sameRoomUpsell !== null,
        })
      );
    },
    [appendEvent]
  );

  const chooseAlternative = useCallback(
    (slot: RecommendationSlot) => {
      setState((prev) => ({ ...prev, activeAlternative: slot }));
      appendEvent(
        createFunnelEvent('ALTERNATIVE_ACCEPTED', {
          roomId: slot.room.roomId,
          kind: slot.kind,
          priceKey: slot.rate.priceKey,
        })
      );
    },
    [appendEvent]
  );

  const attemptCheckout = useCallback(async (): Promise<BookingResult> => {
    const attemptNumber = state.checkoutAttemptCount + 1;
    const result = await simulateBooking(attemptNumber);

    appendEvent(createFunnelEvent('CHECKOUT_ATTEMPT', { attemptNumber, success: result.success }));

    if (!result.success && state.selectedRoomId && state.selectedRate) {
      // The basket was built at rate-selection time and may be stale by now — re-check
      // EVERY alternate rate's price/availability right before any of them is ever shown
      // to the customer, and keep each candidate's result (not just the winner's).
      const { recommendations, audit } = confirmRecommendations(rooms, state.selectedRoomId, state.selectedRate);

      appendEvent(
        createFunnelEvent('RECOMMENDATIONS_REVALIDATED', {
          closestPrice: audit.closestPrice.map((c) => ({ priceKey: c.rate.priceKey, priceConfirmed: c.priceConfirmed })),
          sameRoomUpsell: audit.sameRoomUpsell.map((c) => ({ priceKey: c.rate.priceKey, priceConfirmed: c.priceConfirmed })),
        })
      );

      setState((prev) => ({
        ...prev,
        checkoutAttemptCount: attemptNumber,
        recommendations,
        revalidationAudit: audit,
      }));

      appendEvent(
        createFunnelEvent('ALTERNATIVE_SHOWN', {
          closestPriceRoomId: recommendations.closestPrice?.room.roomId ?? null,
          sameRoomUpsellPriceKey: recommendations.sameRoomUpsell?.rate.priceKey ?? null,
        })
      );
    } else {
      setState((prev) => ({ ...prev, checkoutAttemptCount: attemptNumber }));
    }

    return result;
  }, [appendEvent, state.checkoutAttemptCount, state.selectedRoomId, state.selectedRate]);

  const resetCheckout = useCallback(() => {
    setState((prev) => ({ ...prev, checkoutAttemptCount: 0, activeAlternative: null }));
  }, []);

  const rejectAlternative = useCallback(() => {
    appendEvent(createFunnelEvent('ALTERNATIVE_REJECTED', {}));
  }, [appendEvent]);

  const value = useMemo<BookingContextValue>(
    () => ({ ...state, hydrated, selectRate, chooseAlternative, attemptCheckout, resetCheckout, rejectAlternative }),
    [state, hydrated, selectRate, chooseAlternative, attemptCheckout, resetCheckout, rejectAlternative]
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within a BookingProvider');
  return ctx;
}
