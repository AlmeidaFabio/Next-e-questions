import React from "react";
import { FaBookOpen, FaClipboardList, FaListOl, FaPlay } from "react-icons/fa";
import styles from "./StatsSummaryCard.module.css";
import { Edital } from "@/types/Question";

interface StatsSummaryCardProps {
  selectedEdital: Edital | null | undefined;
  selectedSubjects: string[];
  numberOfQuestions: number;
  isLoading: boolean;
  error?: string;
  onStart: () => void;
  onBack: () => void;
  onEditEdital: () => void;
  onEditSubjects: () => void;
  onEditQuestions: () => void;
}

export default function StatsSummaryCard({
  selectedEdital,
  selectedSubjects,
  numberOfQuestions,
  isLoading,
  error,
  onStart,
  onBack,
  onEditEdital,
  onEditSubjects,
  onEditQuestions,
}: StatsSummaryCardProps) {
  // Função para formatar a exibição dos assuntos
  const formatSubjects = (subjects: string[]) => {
    if (subjects.length === 0) return "Todos";
    if (subjects.length === 1) return subjects[0];
    if (subjects.length <= 3) return subjects.join(", ");
    
    // Para muitos assuntos, quebra em linhas
    return subjects.join(", ");
  };

  // Determina se há múltiplos assuntos
  const hasMultipleSubjects = selectedSubjects.length > 3;
  const subjectsText = formatSubjects(selectedSubjects);

  const statsData = [
    {
      label: "Edital",
      value: selectedEdital === null ? "Todos os Editais" : selectedEdital?.title || "-",
      icon: <FaClipboardList />,
      isExpandable: false,
      onEdit: onEditEdital,
      editLabel: "editar edital",
    },
    {
      label: "Assunto(s)",
      value: subjectsText,
      icon: <FaBookOpen />,
      isExpandable: hasMultipleSubjects,
      onEdit: onEditSubjects,
      editLabel: "editar assuntos",
    },
    {
      label: "Questões",
      value: numberOfQuestions.toString(),
      icon: <FaListOl />,
      isExpandable: false,
      onEdit: onEditQuestions,
      editLabel: "editar quantidade de questões",
    }
  ];

  return (
    <>
      <div className={styles.description}>
        Resumo da configuração do seu simulado
      </div>
      <div className={styles.scrollContainer}>
        {statsData.map((stat, index) => (
          <div 
            key={index} 
            className={`${styles.statCard} ${stat.isExpandable ? styles.expandable : ''}`}
          >
            <div className={styles.cardContent}>
              <div className={styles.cardHeader}>
                <div className={`${styles.statInfo} ${!stat.isExpandable ? styles.centered : ''}`}>
                  <span className={styles.statIcon} aria-hidden="true">{stat.icon}</span>
                  <div className={styles.statTextContainer}>
                    <span className={styles.statLabel}>{stat.label}</span>
                    <span 
                      className={`${styles.statValue} ${stat.isExpandable ? styles.multipleSubjects : ''}`}
                      title={stat.isExpandable ? stat.value : undefined}
                    >
                      {stat.value}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.statEditButton}
                  onClick={stat.onEdit}
                  aria-label={stat.editLabel}
                >
                  Editar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <div className={styles.errorMessage} role="alert">
          {error}
        </div>
      )}
      <div className={styles.buttonContainer}>
        <button
          className={`${styles.actionButton} ${isLoading ? styles.actionButtonDisabled : ""}`}
          onClick={onStart}
          disabled={isLoading}
          type="button"
        >
          <span className={styles.buttonGradient}>
            {isLoading ? (
              <span className={styles.loadingContainer}>
                <span className={styles.loadingSpinner} />
                <span className={styles.loadingText}>Preparando...</span>
              </span>
            ) : (
              <span className={styles.buttonContent}>
                <span className={styles.actionButtonText}>Iniciar Simulado</span>
                <span className={styles.buttonIcon} aria-hidden="true"><FaPlay /></span>
              </span>
            )}
          </span>
        </button>
        <button
          className={styles.editButton}
          onClick={onBack}
          type="button"
        >
          <span className={styles.editButtonText}>Voltar</span>
        </button>
      </div>
    </>
  );
}
