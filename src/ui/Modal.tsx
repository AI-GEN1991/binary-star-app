import { createContext, PointerEvent, ReactNode, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import { layer } from '../lib/router';
import { Icon } from './icons';

/* Which dialogs are open, the last one on top. What lies under another one must stay quiet: no video, no keys. */
const stack: HTMLDialogElement[] = [], subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
/** What lies over a dialog: nothing, a sheet that leaves part of it in sight, or a whole page. */
export type Cover = '' | 'sheet' | 'page';
const over = (d?: Element | null): Cover => { const i = stack.indexOf(d as HTMLDialogElement), up = i < 0 ? [] : stack.slice(i + 1); return !up.length ? '' : up.some((x) => x.classList.contains('sheet')) ? 'sheet' : 'page'; };
export const covered = (el?: Element | null) => over(el?.closest('dialog'));
const CoverContext = createContext<Cover>('');
export const useCover = () => useContext(CoverContext);

type Props = { className: string; label: string; onClose?: () => void; backdrop?: boolean; address?: boolean; children: ReactNode };
/** A native dialog: focus stays inside, Escape and Back close it, and focus goes back to where it was. Without `onClose` it has to be answered.
    `address`: it has an address of its own, so Back closes it already. */
export function Modal({ className, label, onClose, backdrop = true, address, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose), cover = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => over(ref.current));
  close.current = onClose;
  useEffect(() => {
    const d = ref.current!, from = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    stack.push(d); tell();
    const gone = close.current && !address ? layer(() => close.current?.()) : undefined;
    d.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
    const closed = () => { if (d.open) return; if (close.current) close.current(); else d.showModal(); };
    d.addEventListener('close', closed);
    return () => {
      gone?.();
      d.removeEventListener('close', closed); d.close();
      stack.splice(stack.indexOf(d), 1); tell();
      if (from?.isConnected && from !== document.body && !from.closest('[inert]')) from.focus({ preventScroll: true });
      else (stack[stack.length - 1]?.querySelector<HTMLElement>('section:not([inert]) h1, h2[tabindex]') || document.getElementById('main'))?.focus({ preventScroll: true });      // the button is gone
    };
  }, []);
  return <dialog ref={ref} className={className} aria-label={label} onCancel={(e) => { if (!close.current) e.preventDefault(); }} onClick={(e) => { if (backdrop && e.target === ref.current) onClose?.(); }}><CoverContext value={cover}>{children}</CoverContext></dialog>;
}
/** A sheet from the bottom on phones, a card in the middle on wide screens. It closes with a tap outside, its button, Escape, or a pull down on the handle. */
export function Sheet({ className = '', label, title, onClose, children }: { className?: string; label: string; title?: string; onClose: () => void; children: ReactNode }) {
  const from = useRef(0);
  const box = (e: PointerEvent) => (e.currentTarget as HTMLElement).closest('dialog')!;
  const down = (e: PointerEvent) => { if ((e.target as Element).closest('button')) return; from.current = e.clientY || 1; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (from.current) box(e).style.translate = `0 ${Math.max(0, e.clientY - from.current)}px`; };
  const up = (e: PointerEvent) => { if (!from.current) return; const far = e.clientY - from.current > 90; from.current = 0; if (far) onClose(); else box(e).style.translate = ''; };
  return (
    <Modal className={'sheet ' + className} label={label} onClose={onClose}>
      <div className="sheet-h" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {title && <h2>{title}</h2>}<button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>
      </div>
      <div className="sheet-b">{children}</div>
    </Modal>
  );
}
