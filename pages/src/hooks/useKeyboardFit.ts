import { useEffect, type RefObject } from 'react';

const OPEN = 'chat-keyboard';

export function useKeyboardFit(card: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;

    const update = () => {
      const was = root.classList.contains(OPEN);
      const shrunk = view.scale < 1.1 && window.innerHeight - view.height > 150;
      const open = shrunk && (was || !!card.current?.contains(document.activeElement));

      if (open) {
        root.style.setProperty('--vv-top', `${view.offsetTop}px`);
        root.style.setProperty('--vv-height', `${view.height}px`);
      }
      if (open === was) return;

      root.classList.toggle(OPEN, open);
      const log = card.current?.querySelector('.chat-log');
      if (open && log) requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
      if (!open) window.scrollTo(0, 0);
    };

    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
      root.classList.remove(OPEN);
    };
  }, [card]);
}
