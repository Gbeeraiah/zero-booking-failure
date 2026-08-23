'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';

const CARD_BRANDS = ['VISA', 'MC', 'AMEX', 'DISC', 'DINERS'];

export function PaymentMethodSelector() {
  const [method, setMethod] = useState<'apple' | 'google' | 'card' | 'paypal' | 'affirm'>('card');

  return (
    <Card>
      <h3 className="font-semibold text-pcln-gray-900">Payment Method</h3>
      <div className="mt-3 space-y-2">
        <PaymentOption id="apple" selected={method === 'apple'} onSelect={() => setMethod('apple')}>
          <span className="font-semibold"> Pay</span>
        </PaymentOption>

        <PaymentOption id="google" selected={method === 'google'} onSelect={() => setMethod('google')}>
          <span className="font-semibold">
            <span className="text-pcln-blue-600">G</span>oogle Pay
          </span>
        </PaymentOption>

        <PaymentOption id="card" selected={method === 'card'} onSelect={() => setMethod('card')}>
          <div className="w-full">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Credit Card or Debit</span>
              <div className="flex gap-1">
                {CARD_BRANDS.map((brand) => (
                  <span
                    key={brand}
                    className="rounded-pcln-sm border border-pcln-gray-200 px-1.5 py-0.5 text-[10px] font-bold text-pcln-gray-600"
                  >
                    {brand}
                  </span>
                ))}
              </div>
            </div>
            {method === 'card' && (
              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  placeholder="VISA ending in 7140"
                  disabled
                  className="w-full rounded-pcln-md border border-pcln-gray-200 bg-pcln-gray-50 px-3 py-2 text-sm text-pcln-gray-600"
                />
                <input
                  type="text"
                  placeholder="CVV code *"
                  className="w-full rounded-pcln-md border border-pcln-gray-200 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
        </PaymentOption>

        <PaymentOption id="paypal" selected={method === 'paypal'} onSelect={() => setMethod('paypal')}>
          <span className="font-semibold text-pcln-blue-700">PayPal</span>
        </PaymentOption>

        <PaymentOption id="affirm" selected={method === 'affirm'} onSelect={() => setMethod('affirm')}>
          <span className="font-semibold">
            affirm <span className="text-xs text-pcln-gray-400">As low as $69/mo. Learn more</span>
          </span>
        </PaymentOption>
      </div>
    </Card>
  );
}

function PaymentOption({
  id,
  selected,
  onSelect,
  children,
}: {
  id: string;
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex items-center gap-3 rounded-pcln-md border p-3 text-sm ${
        selected ? 'border-pcln-blue-500' : 'border-pcln-gray-200'
      }`}
    >
      <input type="radio" id={id} name="payment-method" checked={selected} onChange={onSelect} />
      {children}
    </label>
  );
}
