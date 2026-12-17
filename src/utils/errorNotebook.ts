import { Question } from "@/types/Question";
import { SavedQuiz } from "@/types/Storage";

export type ErrorEntry = {
  question: Question;
  userAnswer: string;
  correctAnswer: string;
  date: string;
  quizId: string;
};

function getStoredAnswer(answers: SavedQuiz["answers"], index: number): string | undefined {
  const answerMap = answers as unknown as Record<string, string | undefined>;
  return answerMap[index] ?? answerMap[String(index)];
}

function getCorrectAnswer(question: Question): string | undefined {
  return question.answer ?? question.options.find(option => option.is_correct)?.text;
}

/**
 * Monta o caderno de erros considerando a tentativa mais recente de cada questão.
 * Se o usuário acertar uma questão depois, ela deixa de aparecer no caderno.
 */
export function buildErrorEntries(quizzes: SavedQuiz[]): ErrorEntry[] {
  const orderedQuizzes = [...quizzes].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const seenQuestions = new Set<number>();
  const entries: ErrorEntry[] = [];

  for (const quiz of orderedQuizzes) {
    quiz.questions.forEach((question, index) => {
      if (seenQuestions.has(question.id)) return;
      seenQuestions.add(question.id);

      const userAnswer = getStoredAnswer(quiz.answers, index);
      const correctAnswer = getCorrectAnswer(question);

      if (!userAnswer || !correctAnswer || userAnswer === correctAnswer) return;

      entries.push({
        question,
        userAnswer,
        correctAnswer,
        date: quiz.date,
        quizId: quiz.id,
      });
    });
  }

  return entries;
}
