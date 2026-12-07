import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

type ToastType = 'ok' | 'err' | 'inf';
interface Item { id: number; message: string; type: ToastType; leaving: boolean }
export interface ToastApi { success(message: string): void; error(message: string): void }

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast precisa de um ToastProvider');
  return api;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(0);

  const show = useCallback((message: string, type: ToastType) => {
    const id = ++nextId.current;
    setItems((list) => [...list, { id, message, type, leaving: false }]);
    setTimeout(() => {
      setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 300);
    }, 4000);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (m) => show(m, 'ok'), error: (m) => show(m, 'err') }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      <div id="toast-container" className="toast-wrap" role="region" aria-label="Avisos" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`toast toast--${t.type}`}
            style={t.leaving ? { opacity: 0, transform: 'translateX(110%)', transition: 'all .3s ease' } : undefined}
          >
            {t.message}
          </div>
        ))}
      </div>
      {children}
    </ToastContext.Provider>
  );
}
