export function ProgressSteps({ steps, current }: { steps: string[]; current: number }) {
  if (!steps.length) return null;
  return (
    <ol className="progress-steps" aria-label="Etapas do conserto">
      {steps.map((step, index) => (
        <li
          key={step}
          className={index < current ? 'done' : index === current ? 'current' : undefined}
          aria-current={index === current ? 'step' : undefined}
        >
          <span>{step}</span>
          {index < current && <span className="sr-only"> (concluída)</span>}
        </li>
      ))}
    </ol>
  );
}
