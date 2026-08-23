import type { HTMLAttributes } from 'react';

type Tone = 'neutral' | 'success' | 'error' | 'gold' | 'blue';

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-pcln-gray-100 text-pcln-gray-600',
  success: 'bg-pcln-success-50 text-pcln-success-700',
  error: 'bg-pcln-error-50 text-pcln-error-700',
  gold: 'bg-pcln-gold-50 text-pcln-gold-500',
  blue: 'bg-pcln-blue-50 text-pcln-blue-700',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-pcln-sm px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    />
  );
}
