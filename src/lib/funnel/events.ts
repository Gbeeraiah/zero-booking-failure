export type FunnelEventType =
  | 'RATE_SELECTED'
  | 'RECOMMENDATIONS_BUILT'
  | 'CHECKOUT_ATTEMPT'
  | 'RECOMMENDATIONS_REVALIDATED'
  | 'ALTERNATIVE_SHOWN'
  | 'ALTERNATIVE_ACCEPTED'
  | 'ALTERNATIVE_REJECTED';

export interface FunnelEvent {
  type: FunnelEventType;
  timestamp: number;
  detail: Record<string, unknown>;
}

export function createFunnelEvent(type: FunnelEventType, detail: Record<string, unknown> = {}): FunnelEvent {
  return { type, timestamp: Date.now(), detail };
}

export function logFunnelEvent(event: FunnelEvent): void {
  if (typeof console !== 'undefined') {
    // eslint-disable-next-line no-console
    console.log(`[funnel] ${new Date(event.timestamp).toLocaleTimeString()} ${event.type}`, event.detail);
  }
}
