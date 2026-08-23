import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success';

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: 'bg-pcln-blue-600 text-white hover:bg-pcln-blue-700 disabled:bg-pcln-gray-200 disabled:text-pcln-gray-400',
  secondary:
    'bg-white text-pcln-blue-600 border border-pcln-blue-600 hover:bg-pcln-blue-50 disabled:border-pcln-gray-200 disabled:text-pcln-gray-400',
  ghost: 'bg-transparent text-pcln-gray-600 hover:bg-pcln-gray-100',
  success: 'bg-pcln-success-500 text-white hover:bg-pcln-success-700 disabled:bg-pcln-gray-200 disabled:text-pcln-gray-400',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-pcln-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
