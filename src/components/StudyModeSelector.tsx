import { FaBookOpen, FaClipboardList } from "react-icons/fa";
import styles from "./StudyModeSelector.module.css";

export type StudyMode = "edital" | "assunto";

interface StudyModeSelectorProps {
  onSelect: (mode: StudyMode) => void;
}

export default function StudyModeSelector({ onSelect }: StudyModeSelectorProps) {
  return (
    <div className={styles.container}>
      <p className={styles.description}>
        Como você quer montar seu simulado?
      </p>

      <div className={styles.options}>
        <button
          className={styles.option}
          onClick={() => onSelect("edital")}
          type="button"
        >
          <span className={styles.icon} aria-hidden="true"><FaClipboardList /></span>
          <span className={styles.optionContent}>
            <span className={styles.optionTitle}>Por edital</span>
            <span className={styles.optionDescription}>
              Escolha um edital e depois refine os assuntos.
            </span>
          </span>
        </button>

        <button
          className={styles.option}
          onClick={() => onSelect("assunto")}
          type="button"
        >
          <span className={styles.icon} aria-hidden="true"><FaBookOpen /></span>
          <span className={styles.optionContent}>
            <span className={styles.optionTitle}>Por assunto</span>
            <span className={styles.optionDescription}>
              Escolha diretamente os assuntos que quer estudar.
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
