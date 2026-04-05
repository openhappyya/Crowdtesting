export interface Question {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  textbookReference?: string;
  userAnswer?: string;
  isCorrect?: boolean;
}

export type QuestionType = 
  | 'listening' 
  | 'reading' 
  | 'fill_blank' 
  | 'writing' 
  | 'speaking'
  | 'custom';

export interface ExamConfig {
  id: string;
  name: string;
  questionTypes: QuestionTypeConfig[];
  totalQuestions: number;
  createdAt: string;
}

export interface QuestionTypeConfig {
  type: QuestionType;
  count: number;
  customDescription?: string;
}

export interface Exam {
  id: string;
  configId: string;
  questions: Question[];
  createdAt: string;
  submittedAt?: string;
  score?: number;
  totalScore?: number;
}

export interface Textbook {
  id: string;
  name: string;
  fileName: string;
  content: TextbookChunk[];
  uploadedAt: string;
}

export interface TextbookChunk {
  id: string;
  content: string;
  pageNumber: number;
  metadata?: {
    section?: string;
    grammarPoints?: string[];
    vocabulary?: string[];
  };
}

export interface ModelStatus {
  isLoaded: boolean;
  isLoading: boolean;
  progress: number;
  modelName: string;
  error?: string;
}

export interface ExamHistory {
  id: string;
  examId: string;
  examName: string;
  score: number;
  totalScore: number;
  percentage: number;
  completedAt: string;
  questionCount: number;
  correctCount: number;
}
