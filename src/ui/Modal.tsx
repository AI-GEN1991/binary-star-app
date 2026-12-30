import { ReactNode, useEffect, useRef } from 'react';
/** A native dialog: focus stays inside, Escape closes it. */
export function Modal({ className, label, onClose, backdrop = true, children }: { className: string; label: string; onClose: () => void; backdrop?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const d = ref.current!, from = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    const closed = () => { if (!d.open) close.current(); };
    d.addEventListener('close', closed);
    return () => { d.removeEventListener('close', closed); d.close(); if (from?.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} className={className} aria-label={label} onClick={(e) => { if (backdrop && e.target === ref.current) onClose(); }}>{children}</dialog>;
}
