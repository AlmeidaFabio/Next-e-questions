import React from "react";
import { FaArrowRight, FaCheck } from "react-icons/fa";
import styles from "./EditalSelector.module.css";
import { Edital } from "@/types/Question";
import { formatTitleCase } from "@/utils/formatLabel";

interface EditalSelectorProps {
  editais: Edital[];
  selectedEdital: Edital | null | undefined;
  onSelectEdital: (edital: Edital | null) => void;
  onConclude: () => void;
  onBack?: () => void;
}

export default function EditalSelector({ editais, selectedEdital, onSelectEdital, onConclude, onBack }: EditalSelectorProps) {
  const editalOptions = [...editais].sort((a, b) =>
      formatTitleCase(a.title).localeCompare(formatTitleCase(b.title), 'pt-BR')
    );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <p className={styles.subtitle}>
          Escolha o edital que deseja utilizar no seu simulado
        </p>
      </div>
      
      <div className={styles.scrollContainer}>
        {editalOptions.map((edital) => {
          const isSelected = selectedEdital?.id === edital.id;
          return (
            <button
              key={edital.id}
              className={`${styles.editalCard} ${isSelected ? styles.editalCardSelected : ''}`}
              onClick={() => onSelectEdital(edital)}
              aria-pressed={isSelected}
              type="button"
            >
              <div className={styles.cardGradient}>
                <div className={styles.cardContent}>
                  <div className={styles.cardHeader}>
                    <span className={styles.editalTitle}>
                      {formatTitleCase(edital.title)}
                    </span>
                    {isSelected && (
                      <div className={styles.checkContainer}>
                        <FaCheck size={14} className={styles.checkIcon} />
                      </div>
                    )}
                  </div>
                  {edital.description && (
                    <span className={styles.editalDescription}>
                      {edital.description}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      
      <div className={styles.actionsRow}>
        {onBack && (
          <button className={styles.backActionButton} onClick={onBack} type="button">
            Voltar
          </button>
        )}
        {selectedEdital !== undefined && (
          <button className={styles.actionButton} onClick={onConclude} type="button">
            <div className={styles.buttonGradient}>
              <div className={styles.buttonContent}>
                <div className={styles.buttonTextContainer}>
                  <span className={styles.actionButtonText}>Continuar</span>
                  <span className={styles.actionButtonSubtext}>Próximo passo</span>
                </div>
                <div className={styles.buttonIconContainer}>
                  <span className={styles.buttonIconGradient}>
                    <FaArrowRight size={18} className={styles.buttonIcon} />
                  </span>
                </div>
              </div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
