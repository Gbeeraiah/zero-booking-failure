'use client';

import { useState } from 'react';
import { useBooking } from '@/context/booking-context';

export function FunnelDebugPanel() {
  const { funnelEvents } = useBooking();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50 font-mono text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-pcln-md bg-pcln-gray-900 px-3 py-2 text-white shadow-lg"
      >
        {open ? 'Hide' : 'Show'} recovery funnel ({funnelEvents.length})
      </button>

      {open && (
        <div className="mt-2 max-h-80 w-80 overflow-y-auto rounded-pcln-md border border-pcln-gray-200 bg-white p-3 shadow-lg">
          {funnelEvents.length === 0 ? (
            <p className="text-pcln-gray-400">No events yet.</p>
          ) : (
            <ol className="space-y-2">
              {funnelEvents.map((event, index) => (
                <li key={`${event.timestamp}-${index}`} className="border-b border-pcln-gray-100 pb-2 last:border-0">
                  <div className="flex justify-between text-pcln-gray-900">
                    <span className="font-semibold">{event.type}</span>
                    <span className="text-pcln-gray-400">{new Date(event.timestamp).toLocaleTimeString()}</span>
                  </div>
                  {Object.keys(event.detail).length > 0 && (
                    <pre className="mt-1 whitespace-pre-wrap text-pcln-gray-600">
                      {JSON.stringify(event.detail, null, 2)}
                    </pre>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
