import { Card } from '@/components/ui/Card';

export function ContactForm() {
  return (
    <Card>
      <h3 className="font-semibold text-pcln-gray-900">Contact</h3>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <label className="block">
          <span className="text-xs text-pcln-gray-600">Country code *</span>
          <input
            type="text"
            defaultValue="+1"
            className="mt-1 w-full rounded-pcln-md border border-pcln-gray-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="col-span-2 block">
          <span className="text-xs text-pcln-gray-600">Mobile phone number *</span>
          <input
            type="text"
            placeholder="555 123 4567"
            className="mt-1 w-full rounded-pcln-md border border-pcln-gray-200 px-3 py-2 text-sm"
          />
        </label>
      </div>
    </Card>
  );
}
