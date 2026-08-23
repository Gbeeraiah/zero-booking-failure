import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-pcln-lg border border-pcln-gray-200 bg-white p-4 shadow-sm ${className}`}
      {...props}
    />
  );
}
