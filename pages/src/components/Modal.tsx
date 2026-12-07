import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

interface Props { id: string; open: boolean; labelledBy: string; onClose: () => void; children: ReactNode }

const FOCUSABLE = 'button, input, a[href], textarea, select';

export function Modal({ id, open, labelledBy, onClose, children }: Props) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => opener?.focus();
  }, [open]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') return onClose();
    if (event.key !== 'Tab') return;
    const items = [...(dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    const first = items[0];
    const last = items[items.length - 1];
    const from = event.shiftKey ? first : last;
    if (document.activeElement !== from) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }

  return (
    <div id={id} className="modal-overlay" style={{ display: open ? 'flex' : 'none' }} onKeyDown={onKeyDown}>
      <div ref={dialog} className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>{children}</div>
    </div>
  );
}
