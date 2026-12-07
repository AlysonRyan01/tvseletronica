interface Props { id: string; label: string; sending: boolean; cooldownLabel: string | null }

export function SubmitButton({ id, label, sending, cooldownLabel }: Props) {
  return (
    <>
      <button
        id={id}
        type="submit"
        className="btn btn--solid btn--lg btn--block"
        style={{ display: sending ? 'none' : undefined }}
        disabled={cooldownLabel !== null}
      >
        {cooldownLabel ?? label}
      </button>
      {sending && <div className="spinner" role="status" aria-label="Enviando"></div>}
    </>
  );
}
