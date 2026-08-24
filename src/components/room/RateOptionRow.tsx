import type { RateOption } from '@/lib/data/types';
import { Button } from '@/components/ui/Button';

interface RateOptionRowProps {
  rate: RateOption;
  onBook: () => void;
}

export function RateOptionRow({ rate, onBook }: RateOptionRowProps) {
  const hasStrikeThrough = rate.strikeThroughPrice !== null && rate.strikeThroughPrice > rate.totalPrice;

  return (
    <div className="border-t border-pcln-gray-100 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-pcln-blue-700">
            {rate.isRefundable ? 'Fully Refundable' : 'Non Refundable'}
          </p>
          {rate.payWhenYouStayFlag && (
            <p className="text-xs font-semibold text-pcln-gold-500">Pay at the hotel — no charge today</p>
          )}
          {rate.savingsPct !== null && (
            <p className="text-xs text-pcln-blue-600">Returning guests save {rate.savingsPct}%</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {rate.savingsPct !== null && (
            <span className="rounded-pcln-sm bg-pcln-blue-700 px-2 py-1 text-xs font-semibold text-white">
              VIP ${Math.round((rate.strikeThroughPrice ?? rate.totalPrice) - rate.totalPrice)} Off
            </span>
          )}
          <div className="text-right">
            {hasStrikeThrough && (
              <p className="text-xs text-pcln-gray-400 line-through">${rate.strikeThroughPrice!.toFixed(0)}</p>
            )}
            <p className="text-lg font-bold text-pcln-success-500">
              ${(rate.priceExcludingTax ?? rate.totalPrice).toFixed(0)}
            </p>
            <p className="text-xs text-pcln-gray-400">
              Total: ${rate.totalPrice.toFixed(0)} includes taxes &amp; fees
            </p>
          </div>
          <Button variant="success" onClick={onBook}>
            Book
          </Button>
        </div>
      </div>

      {rate.hasBreakfast && (
        <div className="mt-2 flex items-center gap-2 rounded-pcln-md bg-pcln-gray-50 px-3 py-2 text-sm text-pcln-gray-600">
          <span aria-hidden>🎁</span> Price includes breakfast
        </div>
      )}
    </div>
  );
}
