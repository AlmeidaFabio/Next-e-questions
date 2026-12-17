import { ReactNode } from "react";
import { FaBookOpen, FaClipboardCheck } from "react-icons/fa";
import type { QuizMode } from "@/types/QuizState";
import styles from "./QuizModeSelector.module.css";

interface QuizModeSelectorProps {
  selectedMode: QuizMode;
  onSelect: (mode: QuizMode) => void;
  onBack: () => void;
  onContinue: () => void;
}

const MODE_OPTIONS: Array<{
  value: QuizMode;
  title: string;
  description: string;
  icon: ReactNode;
}> = [
  {
    value: "study",
    title: "Estudo",
    description: "Feedback imediato com a explicação após cada resposta.",
    icon: <FaBookOpen />,
  },
  {
    value: "exam",
    title: "Prova",
    description: "Responda sem ver o gabarito e confira o resultado ao finalizar.",
    icon: <FaClipboardCheck />,
  },
];

export default function QuizModeSelector({
  selectedMode,
  onSelect,
  onBack,
  onContinue,
}: QuizModeSelectorProps) {
  return (
    <div className={styles.container}>
      <p className={styles.description}>
        Escolha como deseja responder ao simulado
      </p>

      <div className={styles.options}>
        {MODE_OPTIONS.map(option => (
          <button
            key={option.value}
            className={styles.option}
            onClick={() => onSelect(option.value)}
            aria-pressed={selectedMode === option.value}
            type="button"
          >
            <span className={styles.icon} aria-hidden="true">{option.icon}</span>
            <span className={styles.optionContent}>
              <span className={styles.optionTitle}>{option.title}</span>
              <span className={styles.optionDescription}>{option.description}</span>
            </span>
          </button>
        ))}
      </div>

      <div className={styles.actionsRow}>
        <button className={styles.backActionButton} onClick={onBack} type="button">
          Voltar
        </button>
        <button className={styles.continueButton} onClick={onContinue} type="button">
          Continuar
        </button>
      </div>
    </div>
  );
}
