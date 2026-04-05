import { Exam, Textbook, ExamHistory, ExamConfig } from '@/types';

const STORAGE_KEYS = {
  TEXTBOOKS: 'korean_exam_textbooks',
  EXAMS: 'korean_exam_exams',
  EXAM_HISTORY: 'korean_exam_history',
  EXAM_CONFIGS: 'korean_exam_configs',
  MODEL_CACHE: 'korean_exam_model_cache',
};

export const storage = {
  getTextbooks(): Textbook[] {
    const data = localStorage.getItem(STORAGE_KEYS.TEXTBOOKS);
    return data ? JSON.parse(data) : [];
  },

  saveTextbooks(textbooks: Textbook[]): void {
    localStorage.setItem(STORAGE_KEYS.TEXTBOOKS, JSON.stringify(textbooks));
  },

  addTextbook(textbook: Textbook): void {
    const textbooks = this.getTextbooks();
    textbooks.push(textbook);
    this.saveTextbooks(textbooks);
  },

  removeTextbook(id: string): void {
    const textbooks = this.getTextbooks().filter(t => t.id !== id);
    this.saveTextbooks(textbooks);
  },

  getExams(): Exam[] {
    const data = localStorage.getItem(STORAGE_KEYS.EXAMS);
    return data ? JSON.parse(data) : [];
  },

  saveExams(exams: Exam[]): void {
    localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
  },

  addExam(exam: Exam): void {
    const exams = this.getExams();
    exams.push(exam);
    this.saveExams(exams);
  },

  updateExam(exam: Exam): void {
    const exams = this.getExams();
    const index = exams.findIndex(e => e.id === exam.id);
    if (index !== -1) {
      exams[index] = exam;
      this.saveExams(exams);
    }
  },

  getExamById(id: string): Exam | undefined {
    return this.getExams().find(e => e.id === id);
  },

  getExamHistory(): ExamHistory[] {
    const data = localStorage.getItem(STORAGE_KEYS.EXAM_HISTORY);
    return data ? JSON.parse(data) : [];
  },

  saveExamHistory(history: ExamHistory[]): void {
    localStorage.setItem(STORAGE_KEYS.EXAM_HISTORY, JSON.stringify(history));
  },

  addExamHistory(record: ExamHistory): void {
    const history = this.getExamHistory();
    history.push(record);
    this.saveExamHistory(history);
  },

  removeExamHistory(id: string): void {
    const history = this.getExamHistory().filter(h => h.id !== id);
    this.saveExamHistory(history);
  },

  getExamConfigs(): ExamConfig[] {
    const data = localStorage.getItem(STORAGE_KEYS.EXAM_CONFIGS);
    return data ? JSON.parse(data) : [];
  },

  saveExamConfigs(configs: ExamConfig[]): void {
    localStorage.setItem(STORAGE_KEYS.EXAM_CONFIGS, JSON.stringify(configs));
  },

  addExamConfig(config: ExamConfig): void {
    const configs = this.getExamConfigs();
    configs.push(config);
    this.saveExamConfigs(configs);
  },

  removeExamConfig(id: string): void {
    const configs = this.getExamConfigs().filter(c => c.id !== id);
    this.saveExamConfigs(configs);
  },

  clearAll(): void {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  },
};
