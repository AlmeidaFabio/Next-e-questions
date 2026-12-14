"use client";
import React, { useState, useEffect } from "react";
import { useQuiz } from "@/hooks/useQuiz";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Header } from "@/components/Header";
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
  const [editalSubjects, setEditalSubjects] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [numberOfQuestions, setNumberOfQuestions] = useState<number>(10);
  const [step, setStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    editalService.fetchAll().then(setEditais).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedEdital) {
      editalService.fetchSubjects(selectedEdital.id)
        .then(setEditalSubjects)
        .catch(() => setEditalSubjects([]));
    } else {
      setEditalSubjects([]);
    }
  }, [selectedEdital]);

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

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Header />
        <div className={`${styles.container} pt-16`}>
          <div className={styles.backgroundGradient}>
            <div className={styles.header}>
              <p className={styles.subtitle}>
                Monte seu Simulado
              </p>
            </div>
            <div className={styles.buttonSection}>
              {step === 1 && (
                <EditalSelector
                  editais={editais}
                  selectedEdital={selectedEdital}
                  onSelectEdital={setSelectedEdital}
                  onConclude={() => setStep(2)}
                />
              )}
              
              {step === 2 && (
                <SubjectSelector
                  selectedSubjects={selectedSubjects}
                  onSubjectsChange={setSelectedSubjects}
                  subjects={selectedEdital ? editalSubjects : undefined}
                  onConclude={() => setStep(3)}
                />
              )}
              
              {step === 3 && (
                <QuestionNumberSelector
                  numberOfQuestions={numberOfQuestions}
                  setNumberOfQuestions={setNumberOfQuestions}
                  options={QUESTION_OPTIONS}
                  onConclude={() => setStep(4)}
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
                  onEdit={() => {
                    setLoadError("");
                    setStep(1);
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
        </div>
      </div>
    </ProtectedRoute>
  );
}
