import type { RateOption } from '@/lib/data/types';
import { stay } from '@/lib/data/stay';
import { Card } from '@/components/ui/Card';

interface PriceSummaryCardProps {
  rate: RateOption;
}

export function PriceSummaryCard({ rate }: PriceSummaryCardProps) {
  const perNight = rate.priceExcludingTax ?? rate.totalPrice;
  const taxesAndFees = rate.totalPrice - perNight;

  return (
    <Card>
      <div className="flex items-center justify-between text-sm">
        <span className="text-pcln-gray-600">Price per night</span>
        <div className="text-right">
          {rate.strikeThroughPrice !== null && (
            <span className="mr-1 text-pcln-gray-400 line-through">${rate.strikeThroughPrice.toFixed(2)}</span>
          )}
          <span className="font-semibold text-pcln-gray-900">${perNight.toFixed(2)}</span>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between text-sm text-pcln-gray-600">
        <span>{stay.rooms} room</span>
      </div>
      <div className="flex items-center justify-between text-sm text-pcln-gray-600">
        <span>Number of nights</span>
        <span>{stay.nights}</span>
      </div>
      <div className="flex items-center justify-between text-sm text-pcln-gray-600">
        <span>Taxes and fees</span>
        <span>${taxesAndFees.toFixed(2)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-pcln-gray-100 pt-3">
        <span className="font-semibold text-pcln-success-700">Total charges</span>
        <span className="text-lg font-bold text-pcln-success-700">${rate.totalPrice.toFixed(2)}</span>
      </div>
      <p className="text-xs text-pcln-gray-400">As low as ${Math.max(1, Math.round(rate.totalPrice / 17))}/mo with affirm. Learn more</p>

      <div className="mt-4 rounded-pcln-md border border-pcln-gray-100 p-3 text-sm text-pcln-blue-600">
        Have a promo code?
      </div>

      <p className="mt-4 text-xs text-pcln-gray-400">
        Prices in USD. Prices include all taxes and fees charged by Priceline.
      </p>
      <p className="mt-2 text-sm font-semibold text-pcln-gray-900">Our Best Price. GUARANTEED.</p>
      <p className="text-xs text-pcln-gray-400">
        Exclusively for Priceline members. Book now and we&apos;ll refund the difference if you find a lower price on
        Priceline.
      </p>
    </Card>
  );
}
