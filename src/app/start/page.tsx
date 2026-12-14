"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useQuiz } from "@/hooks/useQuiz";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { QuizStepProgress } from "@/components/QuizStepProgress";
import EditalSelector from "@/components/EditalSelector";
import SubjectSelector from "@/components/SubjectSelector";
import QuestionNumberSelector from "@/components/QuestionNumberSelector";
import StatsSummaryCard from "@/components/StatsSummaryCard";
import editalService from "@/services/editalService";
import questionService from "@/services/questionService";
import { authService } from "@/services/authService";
import { Edital } from "@/types/Question";
import styles from "../page.module.css";

const QUESTION_OPTIONS = [10, 20, 30, 40, 50];

export default function StartPage() {
  const quizCtx = useQuiz();
  const router = useRouter();

  const [editais, setEditais] = useState<Edital[]>([]);
  const [selectedEdital, setSelectedEdital] = useState<Edital | null | undefined>(undefined);
  const [editaisLoading, setEditaisLoading] = useState(true);
  const [editaisError, setEditaisError] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [numberOfQuestions, setNumberOfQuestions] = useState<number>(10);
  const [step, setStep] = useState<number>(1);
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
        editalId: selectedEdital?.id ?? null,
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
        payload: { edital: selectedEdital ?? null, subjects: selectedSubjects }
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

  return (
    <ProtectedRoute>
      <AppShell>
        <main id="conteudo" className={styles.container}>
          <div className={styles.backgroundGradient}>
            <div className={styles.header}>
              <h1 className={styles.pageTitle}>
                Monte seu Simulado
              </h1>
            </div>
            <QuizStepProgress currentStep={step} />
            <div className={styles.buttonSection}>
              {step === 1 && (
                editaisLoading ? (
                  <div className={styles.selectionState} role="status" aria-live="polite">
                    Carregando editais...
                  </div>
                ) : editaisError ? (
                  <div className={styles.selectionState} role="alert">
                    <p>{editaisError}</p>
                    <button className={styles.retryButton} onClick={() => void loadEditais()} type="button">
                      Tentar novamente
                    </button>
                  </div>
                ) : (
                  <EditalSelector
                    editais={editais}
                    selectedEdital={selectedEdital}
                    onSelectEdital={handleSelectEdital}
                    onConclude={() => setStep(2)}
                  />
                )
              )}
              
              {step === 2 && (
                <SubjectSelector
                  selectedSubjects={selectedSubjects}
                  onSubjectsChange={setSelectedSubjects}
                  editalId={selectedEdital?.id ?? null}
                  onConclude={() => setStep(3)}
                  onBack={() => {
                    setLoadError("");
                    setStep(1);
                  }}
                />
              )}
              
              {step === 3 && (
                <QuestionNumberSelector
                  numberOfQuestions={numberOfQuestions}
                  setNumberOfQuestions={setNumberOfQuestions}
                  options={QUESTION_OPTIONS}
                  onConclude={() => setStep(4)}
                  onBack={() => {
                    setLoadError("");
                    setStep(2);
                  }}
                />
              )}
              
              {step === 4 && (
                <StatsSummaryCard
                  selectedEdital={selectedEdital}
                  selectedSubjects={selectedSubjects}
                  numberOfQuestions={numberOfQuestions}
                  isLoading={isLoading}
                  error={loadError}
                  onStart={handleStartQuiz}
                  onBack={() => {
                    setLoadError("");
                    setStep(3);
                  }}
                  onEditEdital={() => {
                    setLoadError("");
                    setStep(1);
                  }}
                  onEditSubjects={() => {
                    setLoadError("");
                    setStep(2);
                  }}
                  onEditQuestions={() => {
                    setLoadError("");
                    setStep(3);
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
