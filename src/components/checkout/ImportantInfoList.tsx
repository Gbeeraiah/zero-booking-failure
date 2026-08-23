import type { RateOption } from '@/lib/data/types';
import { Card } from '@/components/ui/Card';

interface ImportantInfoListProps {
  rate: RateOption;
}

export function ImportantInfoList({ rate }: ImportantInfoListProps) {
  return (
    <Card>
      <h3 className="font-semibold text-pcln-gray-900">Important Information</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-pcln-gray-600">
        <li>
          This rate is <strong>{rate.isRefundable ? 'fully refundable' : 'non-refundable'}</strong>.
        </li>
        <li>Check-in begins at 4pm and check-out is at 11am.</li>
        <li>
          By selecting Book &amp; Pay you agree to the Booking Conditions, Terms &amp; Conditions and Privacy Policy.
        </li>
      </ul>
    </Card>
  );
}
