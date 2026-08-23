'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: 'md' | 'lg';
}

const SIZE_CLASSES: Record<Required<ModalProps>['size'], string> = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
};

export function Modal({ open, onClose, children, size = 'md' }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      className={`w-full ${SIZE_CLASSES[size]} rounded-pcln-lg border border-pcln-gray-200 bg-white p-0 shadow-lg backdrop:bg-black/40`}
    >
      <div className="p-6">{children}</div>
    </dialog>
  );
}
