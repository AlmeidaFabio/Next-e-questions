import React, { useState, useEffect } from "react";
import type { IconType } from "react-icons";
import { FaBalanceScale, FaBookOpen, FaCalculator, FaFlask, FaGlobeAmericas, FaLandmark, FaSearch, FaTimesCircle } from "react-icons/fa";
import styles from "./SubjectSelector.module.css";
import questionService from "@/services/questionService";
import editalService from "@/services/editalService";
import { formatTitleCase } from "@/utils/formatLabel";

interface SubjectSelectorProps {
  selectedSubjects: string[];
  onSubjectsChange: (subjects: string[]) => void;
  editalId?: number | null;
  onConclude?: () => void;
  onBack?: () => void;
}

const subjectIcons: Record<string, IconType> = {
  Português: FaBookOpen,
  "Língua Portuguesa": FaBookOpen,
  Matemática: FaCalculator,
  Direito: FaBalanceScale,
  "Noções de Direito": FaBalanceScale,
  História: FaLandmark,
  Geografia: FaGlobeAmericas,
  Química: FaFlask,
};

export default function SubjectSelector({
  selectedSubjects,
  onSubjectsChange,
  editalId,
  onConclude,
  onBack,
}: SubjectSelectorProps) {
  const [subjects, setSubjects] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setLoadError("");

    const loadSubjects = async () => {
      try {
        const loadedSubjects = editalId
          ? await editalService.fetchSubjects(editalId)
          : await questionService.fetchSubjects();

        if (cancelled) return;

        const sortedSubjects = [...loadedSubjects].sort((a, b) => {
          const subjectA = formatTitleCase(a) || "Assunto não definido";
          const subjectB = formatTitleCase(b) || "Assunto não definido";
          return subjectA.localeCompare(subjectB, "pt-BR");
        });
        setSubjects(sortedSubjects);
      } catch {
        if (cancelled) return;
        setSubjects([]);
        setLoadError("Não foi possível carregar os assuntos. Verifique sua conexão e tente novamente.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadSubjects();

    return () => {
      cancelled = true;
    };
  }, [editalId, reloadKey]);

  const handleSubjectToggle = (subject: string) => {
    const newSelectedSubjects = selectedSubjects.includes(subject)
      ? selectedSubjects.filter((s) => s !== subject)
      : [...selectedSubjects, subject];
    onSubjectsChange(newSelectedSubjects);
  };

  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
  const filteredSubjects = subjects.filter((subject) =>
    formatTitleCase(subject).toLocaleLowerCase("pt-BR").includes(normalizedSearch)
  );

  if (isLoading) {
    return (
      <div className={styles.loadingContainer} role="status" aria-live="polite">
        <span className={styles.loadingSpinner} />
        <span className={styles.loadingText}>Carregando assuntos...</span>
        {onBack && (
          <button className={styles.backButton} onClick={onBack} type="button">
            Voltar
          </button>
        )}
      </div>
    );
  }

  if (loadError || subjects.length === 0) {
    return (
      <div className={styles.errorContainer} role="alert">
        <span className={styles.errorIcon} aria-hidden="true"><FaTimesCircle /></span>
        <span className={styles.errorTitle}>
          {loadError ? "Não foi possível carregar os assuntos" : "Nenhum assunto encontrado"}
        </span>
        <span className={styles.errorText}>
          {loadError || "Não há assuntos disponíveis para os filtros escolhidos."}
        </span>
        <div className={styles.errorActions}>
          <button
            className={styles.retryButton}
            onClick={() => setReloadKey(value => value + 1)}
            type="button"
          >
            Tentar novamente
          </button>
          {onBack && (
            <button className={styles.backButton} onClick={onBack} type="button">
              Voltar
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.description}>
        Selecione os assuntos que deseja incluir no seu simulado
      </div>
      <input
        placeholder="Buscar assunto..."
        className={styles.searchInput}
        value={search}
        onChange={e => setSearch(e.target.value)}
        type="search"
        aria-label="Buscar assunto"
      />
      <div className={styles.scrollContainer}>
        {filteredSubjects.length > 0 ? (
          filteredSubjects.map((subject) => {
            const isSelected = selectedSubjects.includes(subject);
            const normalizedSubject = formatTitleCase(subject);
            const SubjectIcon = subjectIcons[normalizedSubject] ?? subjectIcons[subject] ?? FaBookOpen;
            return (
              <button
                key={subject}
                className={
                  isSelected
                    ? `${styles.subjectCard} ${styles.subjectCardSelected}`
                    : styles.subjectCard
                }
                onClick={() => handleSubjectToggle(subject)}
                aria-pressed={isSelected}
                type="button"
              >
                <div>
                  <div className={styles.cardContent}>
                    <div className={styles.cardHeader}>
                      <div className={styles.subjectInfo}>
                        <span className={styles.subjectIcon} aria-hidden="true"><SubjectIcon /></span>
                        <span className={isSelected ? `${styles.subjectTitle} ${styles.selectedText}` : styles.subjectTitle}>
                          {normalizedSubject || "Assunto não definido"}
                        </span>
                      </div>
                      {isSelected ? (
                        <span className={styles.checkContainer}>
                          <span className={styles.checkIcon}>✓</span>
                        </span>
                      ) : (
                        <span className={styles.iconPlaceholder} />
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className={styles.noResultsContainer}>
            <span className={styles.noResultsIcon} aria-hidden="true"><FaSearch /></span>
            <span className={styles.noResultsText}>
              Nenhum assunto encontrado para &quot;{search}&quot;
            </span>
          </div>
        )}
      </div>
      {(onBack || (selectedSubjects.length > 0 && onConclude)) && (
        <div className={styles.actionsRow}>
          {onBack && (
            <button className={styles.backActionButton} onClick={onBack} type="button">
              Voltar
            </button>
          )}
          {selectedSubjects.length > 0 && onConclude && (
            <button className={styles.actionButton} onClick={onConclude} type="button">
              <span className={styles.buttonGradient}>
                <span className={styles.actionButtonText}>
                  Continuar ({selectedSubjects.length} assunto{selectedSubjects.length > 1 ? "s" : ""})
                </span>
              </span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
