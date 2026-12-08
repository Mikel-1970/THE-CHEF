import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

let openPanels = 0;
let previousOverflow = '';

/** Native modal semantics keep keyboard focus inside the current panel,
 * including when personalization is opened from the ingredients panel. */
export function RecipePanelDialog({ labelledBy, children, onClose, busy = false, revision = false }: {
  labelledBy: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  revision?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element) return;
    if (openPanels++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    element.showModal();
    return () => {
      element.close();
      if (--openPanels === 0) document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  return createPortal(<dialog
    ref={dialog}
    className={`recipe-native-dialog${revision ? ' recipe-revision-dialog' : ''}`}
    aria-labelledby={labelledBy}
    aria-busy={busy || undefined}
    tabIndex={-1}
    onKeyDown={event => {
      if (event.key !== 'Tab') return;
      const element = event.currentTarget;
      const topmost = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1);
      if (topmost !== element) return;
      const focusable = Array.from(element.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex],[contenteditable="true"]'))
        .filter(node => node.tabIndex >= 0 && !node.matches(':disabled,[hidden],[aria-hidden="true"]') && !node.closest('[inert]') && node.getClientRects().length > 0 && !['hidden','collapse'].includes(getComputedStyle(node).visibility));
      const first = focusable[0], last = focusable.at(-1), active = document.activeElement;
      if (!first) { event.preventDefault(); element.focus(); return; }
      if (event.shiftKey && (active === first || active === element || !element.contains(active))) { event.preventDefault(); last!.focus(); }
      else if (!event.shiftKey && (active === last || active === element || !element.contains(active))) { event.preventDefault(); first.focus(); }
    }}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}
  >{children}</dialog>, document.body);
}
