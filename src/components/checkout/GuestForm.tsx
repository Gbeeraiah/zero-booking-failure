import { Card } from '@/components/ui/Card';

export function GuestForm() {
  return (
    <Card>
      <h3 className="font-semibold text-pcln-gray-900">Guest Name</h3>
      <p className="mt-1 text-xs text-pcln-gray-400">
        The guest checking into each hotel room must be 21 or older, present a valid photo ID and credit card.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs text-pcln-gray-600">First name *</span>
          <input
            type="text"
            placeholder="Jordan"
            className="mt-1 w-full rounded-pcln-md border border-pcln-gray-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs text-pcln-gray-600">Last name *</span>
          <input
            type="text"
            placeholder="Rivera"
            className="mt-1 w-full rounded-pcln-md border border-pcln-gray-200 px-3 py-2 text-sm"
          />
        </label>
      </div>
    </Card>
  );
}
