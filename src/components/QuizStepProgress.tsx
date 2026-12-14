import styles from "./QuizStepProgress.module.css";

const STEPS = ["Edital", "Assuntos", "Quantidade", "Revisão"];

export function QuizStepProgress({ currentStep }: { currentStep: number }) {
  return (
    <nav aria-label="Etapas de montagem do simulado" className={styles.nav}>
      <ol className={styles.list}>
        {STEPS.map((label, index) => {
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
