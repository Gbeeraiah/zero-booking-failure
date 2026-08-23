interface PriceTagProps {
  amount: number;
  currency?: string;
  size?: 'sm' | 'lg';
}

export function PriceTag({ amount, currency = 'USD', size = 'sm' }: PriceTagProps) {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

  return (
    <span className={size === 'lg' ? 'text-2xl font-bold text-pcln-gray-900' : 'text-base font-semibold text-pcln-gray-900'}>
      {formatted}
    </span>
  );
}
