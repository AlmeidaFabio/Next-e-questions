import styles from "./QuizStepProgress.module.css";

const DEFAULT_STEPS = ["Edital", "Assuntos", "Quantidade", "Revisão"];

export function QuizStepProgress({
  currentStep,
  steps = DEFAULT_STEPS,
}: {
  currentStep: number;
  steps?: string[];
}) {
  return (
    <nav aria-label="Etapas de montagem do simulado" className={styles.nav}>
      <ol className={styles.list}>
        {steps.map((label, index) => {
          const step = index + 1;
          const state = step < currentStep ? "completed" : step === currentStep ? "current" : "upcoming";

          return (
            <li
              key={label}
              className={`${styles.step} ${styles[state]}`}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span className={styles.number} aria-hidden="true">
                {state === "completed" ? "✓" : step}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
