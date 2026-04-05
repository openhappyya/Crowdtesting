import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Textbook, Exam, ExamConfig, ExamHistory, ModelStatus, Question } from '@/types';
import { storage } from '@/utils/storage';
import { webLLMService } from '@/services/webllm';
import { pdfParserService } from '@/services/pdfParser';
import { examGeneratorService } from '@/services/examGenerator';
import { answerEvaluationService } from '@/services/answerEvaluation';

interface AppState {
  textbooks: Textbook[];
  exams: Exam[];
  examConfigs: ExamConfig[];
  examHistory: ExamHistory[];
  currentExam: Exam | null;
  currentQuestionIndex: number;
  modelStatus: ModelStatus;
  isLoading: boolean;
  error: string | null;

  loadModel: (modelId?: string, onProgress?: (progress: number, message: string) => void) => Promise<void>;
  uploadTextbook: (file: File) => Promise<void>;
  removeTextbook: (id: string) => void;
  createExamConfig: (config: Omit<ExamConfig, 'id' | 'createdAt'>) => void;
  removeExamConfig: (id: string) => void;
  generateExam: (configId: string) => Promise<void>;
  startExam: (examId: string) => void;
  answerQuestion: (questionId: string, answer: string) => void;
  submitExam: () => Promise<void>;
  setCurrentQuestionIndex: (index: number) => void;
  clearError: () => void;
  clearAllData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      textbooks: [],
      exams: [],
      examConfigs: [],
      examHistory: [],
      currentExam: null,
      currentQuestionIndex: 0,
      modelStatus: {
        isLoaded: false,
        isLoading: false,
        progress: 0,
        modelName: 'Qwen2-0.5B-Instruct-q4f32_1-MLC-1k',
      },
      isLoading: false,
      error: null,

      loadModel: async (modelId, onProgress) => {
        set({ isLoading: true, error: null });
        try {
          await webLLMService.loadModel(modelId, (progress, message) => {
            set({
              modelStatus: {
                ...webLLMService.getStatus(),
                progress,
              },
            });
            onProgress?.(progress, message);
          });
          set({
            modelStatus: webLLMService.getStatus(),
            isLoading: false,
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '模型加载失败',
            isLoading: false,
            modelStatus: webLLMService.getStatus(),
          });
        }
      },

      uploadTextbook: async (file: File) => {
        set({ isLoading: true, error: null });
        try {
          const textbook = await pdfParserService.parsePDF(file);
          const textbooks = [...get().textbooks, textbook];
          storage.saveTextbooks(textbooks);
          set({ textbooks, isLoading: false });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '教材上传失败',
            isLoading: false,
          });
        }
      },

      removeTextbook: (id: string) => {
        const textbooks = get().textbooks.filter(t => t.id !== id);
        storage.saveTextbooks(textbooks);
        set({ textbooks });
      },

      createExamConfig: (config) => {
        const newConfig: ExamConfig = {
          ...config,
          id: Math.random().toString(36).substring(2, 15),
          createdAt: new Date().toISOString(),
        };
        const examConfigs = [...get().examConfigs, newConfig];
        storage.saveExamConfigs(examConfigs);
        set({ examConfigs });
      },

      removeExamConfig: (id: string) => {
        const examConfigs = get().examConfigs.filter(c => c.id !== id);
        storage.saveExamConfigs(examConfigs);
        set({ examConfigs });
      },

      generateExam: async (configId: string) => {
        set({ isLoading: true, error: null });
        try {
          const config = get().examConfigs.find(c => c.id === configId);
          if (!config) {
            throw new Error('未找到考试配置');
          }

          const textbooks = get().textbooks;
          if (textbooks.length === 0) {
            throw new Error('请先上传教材');
          }

          const exam = await examGeneratorService.generateExam(config, textbooks);
          const exams = [...get().exams, exam];
          storage.saveExams(exams);
          set({ exams, isLoading: false });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '生成试卷失败',
            isLoading: false,
          });
        }
      },

      startExam: (examId: string) => {
        const exam = get().exams.find(e => e.id === examId);
        if (exam) {
          set({ currentExam: exam, currentQuestionIndex: 0 });
        }
      },

      answerQuestion: (questionId: string, answer: string) => {
        const currentExam = get().currentExam;
        if (!currentExam) return;

        const updatedQuestions = currentExam.questions.map(q =>
          q.id === questionId ? { ...q, userAnswer: answer } : q
        );

        set({
          currentExam: {
            ...currentExam,
            questions: updatedQuestions,
          },
        });
      },

      submitExam: async () => {
        set({ isLoading: true, error: null });
        try {
          const currentExam = get().currentExam;
          if (!currentExam) {
            throw new Error('没有正在进行的考试');
          }

          const textbooks = get().textbooks;
          let totalScore = 0;
          let correctCount = 0;

          const evaluatedQuestions: Question[] = [];

          for (const question of currentExam.questions) {
            if (question.userAnswer !== undefined) {
              const result = await answerEvaluationService.evaluateAnswer(
                question,
                question.userAnswer,
                textbooks
              );

              evaluatedQuestions.push({
                ...question,
                isCorrect: result.isCorrect,
                explanation: result.explanation,
              });

              totalScore += result.score;
              if (result.isCorrect) correctCount++;
            } else {
              evaluatedQuestions.push({
                ...question,
                isCorrect: false,
              });
            }
          }

          const submittedExam: Exam = {
            ...currentExam,
            questions: evaluatedQuestions,
            submittedAt: new Date().toISOString(),
            score: totalScore,
            totalScore: evaluatedQuestions.length,
          };

          const exams = get().exams.map(e =>
            e.id === submittedExam.id ? submittedExam : e
          );
          storage.saveExams(exams);

          const config = get().examConfigs.find(c => c.id === submittedExam.configId);
          const historyRecord: ExamHistory = {
            id: Math.random().toString(36).substring(2, 15),
            examId: submittedExam.id,
            examName: config?.name || '未命名考试',
            score: totalScore,
            totalScore: evaluatedQuestions.length,
            percentage: Math.round((totalScore / evaluatedQuestions.length) * 100),
            completedAt: new Date().toISOString(),
            questionCount: evaluatedQuestions.length,
            correctCount,
          };

          const examHistory = [...get().examHistory, historyRecord];
          storage.saveExamHistory(examHistory);

          set({
            exams,
            examHistory,
            currentExam: submittedExam,
            isLoading: false,
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '提交考试失败',
            isLoading: false,
          });
        }
      },

      setCurrentQuestionIndex: (index: number) => {
        set({ currentQuestionIndex: index });
      },

      clearError: () => {
        set({ error: null });
      },

      clearAllData: () => {
        storage.clearAll();
        set({
          textbooks: [],
          exams: [],
          examConfigs: [],
          examHistory: [],
          currentExam: null,
          currentQuestionIndex: 0,
        });
      },
    }),
    {
      name: 'korean-exam-storage',
      partialize: (state) => ({
        textbooks: state.textbooks,
        exams: state.exams,
        examConfigs: state.examConfigs,
        examHistory: state.examHistory,
      }),
    }
  )
);
