"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useQuiz } from "@/hooks/useQuiz";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { QuizStepProgress } from "@/components/QuizStepProgress";
import StudyModeSelector, { StudyMode } from "@/components/StudyModeSelector";
import QuizModeSelector from "@/components/QuizModeSelector";
import EditalSelector from "@/components/EditalSelector";
import SubjectSelector from "@/components/SubjectSelector";
import QuestionNumberSelector from "@/components/QuestionNumberSelector";
import StatsSummaryCard from "@/components/StatsSummaryCard";
import editalService from "@/services/editalService";
import questionService from "@/services/questionService";
import { authService } from "@/services/authService";
import { Edital } from "@/types/Question";
import { QuizMode } from "@/types/QuizState";
import styles from "../page.module.css";

const QUESTION_OPTIONS = [10, 20, 30, 40, 50];
type StudyStage = "mode" | "edital" | "subjects" | "quantity" | "quizMode" | "review";

export default function StartPage() {
  const quizCtx = useQuiz();
  const router = useRouter();

  const [editais, setEditais] = useState<Edital[]>([]);
  const [selectedEdital, setSelectedEdital] = useState<Edital | null | undefined>(undefined);
  const [editaisLoading, setEditaisLoading] = useState(true);
  const [editaisError, setEditaisError] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [numberOfQuestions, setNumberOfQuestions] = useState<number>(10);
  const [mode, setMode] = useState<StudyMode | null>(null);
  const [quizMode, setQuizMode] = useState<QuizMode>("study");
  const [stage, setStage] = useState<StudyStage>("mode");
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const loadEditais = useCallback(async () => {
    setEditaisLoading(true);
    setEditaisError("");

    try {
      const loadedEditais = await editalService.fetchAll();
      setEditais(loadedEditais);
    } catch {
      setEditaisError("Não foi possível carregar os editais. Verifique sua conexão e tente novamente.");
    } finally {
      setEditaisLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEditais();
  }, [loadEditais]);

  const handleStartQuiz = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const token = await authService.getToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const selectedQuestions = await questionService.startQuiz({
        editalId: mode === "edital" ? (selectedEdital?.id ?? null) : null,
        subjects: selectedSubjects,
        questionCount: numberOfQuestions,
      }, token);

      if (selectedQuestions.length === 0) {
        setLoadError("Não há questões disponíveis para os filtros escolhidos. Ajuste a configuração e tente novamente.");
        return;
      }

      quizCtx.dispatch({
        type: "SET_QUESTIONS",
        payload: { questions: selectedQuestions }
      });
      quizCtx.dispatch({
        type: "START_QUIZ",
        payload: {
          edital: mode === "edital" ? (selectedEdital ?? null) : null,
          subjects: selectedSubjects,
          quizMode,
        }
      });
      router.push("/question");
    } catch {
      setLoadError("Erro ao montar o simulado. Por favor, tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectEdital = (edital: Edital | null) => {
    const previousEditalId = selectedEdital?.id ?? null;
    const nextEditalId = edital?.id ?? null;

    if (previousEditalId !== nextEditalId) {
      setSelectedSubjects([]);
    }

    setSelectedEdital(edital);
    setLoadError("");
  };

  const handleSelectMode = (nextMode: StudyMode) => {
    if (nextMode !== mode) {
      setSelectedEdital(undefined);
      setSelectedSubjects([]);
    }

    setMode(nextMode);
    setLoadError("");
    setStage(nextMode === "edital" ? "edital" : "subjects");
  };

  const handleBackToMode = () => {
    setLoadError("");
    setStage("mode");
  };

  const progressSteps = mode === "edital"
    ? ["Tipo de estudo", "Edital", "Assuntos", "Quantidade", "Modo", "Revisão"]
    : ["Tipo de estudo", "Assuntos", "Quantidade", "Modo", "Revisão"];

  const progressStep = (() => {
    switch (stage) {
      case "mode":
        return 1;
      case "edital":
        return 2;
      case "subjects":
        return mode === "edital" ? 3 : 2;
      case "quantity":
        return mode === "edital" ? 4 : 3;
      case "quizMode":
        return mode === "edital" ? 5 : 4;
      case "review":
        return mode === "edital" ? 6 : 5;
    }
  })();

  return (
    <ProtectedRoute>
      <AppShell>
        <main id="conteudo" className={`${styles.container} ${styles.startShell}`}>
          <div className={styles.backgroundGradient}>
            <div className={styles.header}>
              <h1 className={styles.pageTitle}>
                Monte seu Simulado
              </h1>
            </div>
            <QuizStepProgress currentStep={progressStep} steps={progressSteps} />
            <div className={styles.buttonSection}>
              {stage === "mode" && (
                <StudyModeSelector
                  onSelect={handleSelectMode}
                />
              )}

              {stage === "edital" && mode === "edital" && (
                editaisLoading ? (
                  <div className={styles.selectionState} role="status" aria-live="polite">
                    Carregando editais...
                    <button className={styles.stateBackButton} onClick={handleBackToMode} type="button">
                      Voltar
                    </button>
                  </div>
                ) : editaisError ? (
                  <div className={styles.selectionState} role="alert">
                    <p>{editaisError}</p>
                    <button className={styles.retryButton} onClick={() => void loadEditais()} type="button">
                      Tentar novamente
                    </button>
                    <button className={styles.stateBackButton} onClick={handleBackToMode} type="button">
                      Voltar
                    </button>
                  </div>
                ) : (
                  <EditalSelector
                    editais={editais}
                    selectedEdital={selectedEdital}
                    onSelectEdital={handleSelectEdital}
                    onConclude={() => setStage("subjects")}
                    onBack={handleBackToMode}
                  />
                )
              )}
              
              {stage === "subjects" && (
                <SubjectSelector
                  selectedSubjects={selectedSubjects}
                  onSubjectsChange={setSelectedSubjects}
                  editalId={mode === "edital" ? (selectedEdital?.id ?? null) : null}
                  onConclude={() => setStage("quantity")}
                  onBack={() => {
                    setLoadError("");
                    setStage(mode === "edital" ? "edital" : "mode");
                  }}
                />
              )}
              
              {stage === "quantity" && (
                <QuestionNumberSelector
                  numberOfQuestions={numberOfQuestions}
                  setNumberOfQuestions={setNumberOfQuestions}
                  options={QUESTION_OPTIONS}
                  onConclude={() => setStage("quizMode")}
                  onBack={() => {
                    setLoadError("");
                    setStage("subjects");
                  }}
                />
              )}
              
              {stage === "quizMode" && (
                <QuizModeSelector
                  selectedMode={quizMode}
                  onSelect={setQuizMode}
                  onBack={() => {
                    setLoadError("");
                    setStage("quantity");
                  }}
                  onContinue={() => setStage("review")}
                />
              )}

              {stage === "review" && (
                <StatsSummaryCard
                  selectedEdital={selectedEdital}
                  selectedSubjects={selectedSubjects}
                  numberOfQuestions={numberOfQuestions}
                  quizMode={quizMode}
                  showEdital={mode === "edital"}
                  isLoading={isLoading}
                  error={loadError}
                  onStart={handleStartQuiz}
                  onBack={() => {
                    setLoadError("");
                    setStage("quizMode");
                  }}
                  onEditEdital={() => {
                    setLoadError("");
                    setStage("edital");
                  }}
                  onEditSubjects={() => {
                    setLoadError("");
                    setStage("subjects");
                  }}
                  onEditQuestions={() => {
                    setLoadError("");
                    setStage("quantity");
                  }}
                />
              )}
              
              <div className={styles.motivationalSection}>
                <span className={styles.motivationalText}>
                  &quot;O sucesso é a soma de pequenos esforços repetidos dia após dia&quot;
                </span>
              </div>
            </div>
          </div>
        </main>
      </AppShell>
    </ProtectedRoute>
  );
}
