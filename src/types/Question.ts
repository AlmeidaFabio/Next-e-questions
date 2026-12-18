export type Option = {
  id: number;
  text: string;
  question_id?: number;
  is_correct?: boolean;
};

export type Question = {
  id: number;
  question: string;
  options: Option[];
  topic: string;
  subject: string;
  answer?: string;
  explanation?: string;
}; 

export type AnswerResult = {
  correct: boolean;
  correctOptionId: number;
  correctAnswer: string;
  explanation: string;
}; 

export type Edital = {
  id: number;
  title: string;
  description?: string;
  questions_count?: number;
};
