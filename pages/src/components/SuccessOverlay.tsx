import { Icon, PATHS } from './icons';

export function SuccessOverlay({ message }: { message: string | null }) {
  return (
    <div id="success-overlay" role="status" className="success-overlay" style={{ display: message ? 'flex' : 'none' }}>
      <div className="success-inner">
        <div className="success-circle"><Icon d={PATHS.check} strokeWidth={2.5} /></div>
        <div className="success-msg">{message ?? 'Operação realizada!'}</div>
        <p className="success-sub">Redirecionando…</p>
      </div>
    </div>
  );
}
