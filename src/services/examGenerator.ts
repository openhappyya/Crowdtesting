import { Exam, Question, QuestionType, Textbook, ExamConfig, QuestionTypeConfig } from '@/types';
import { webLLMService } from './webllm';
import { promptService } from './promptService';
import { pdfParserService } from './pdfParser';

class ExamGeneratorService {
  async generateExam(
    config: ExamConfig,
    textbooks: Textbook[]
  ): Promise<Exam> {
    if (textbooks.length === 0) {
      throw new Error('请先上传教材文件');
    }

    if (!webLLMService.getStatus().isLoaded) {
      throw new Error('模型尚未加载，请先加载模型');
    }

    const allQuestions: Question[] = [];

    for (const typeConfig of config.questionTypes) {
      const questions = await this.generateQuestions(
        typeConfig,
        textbooks
      );
      allQuestions.push(...questions);
    }

    const shuffledQuestions = this.shuffleArray(allQuestions);

    const exam: Exam = {
      id: this.generateId(),
      configId: config.id,
      questions: shuffledQuestions,
      createdAt: new Date().toISOString(),
    };

    return exam;
  }

  private async generateQuestions(
    typeConfig: QuestionTypeConfig,
    textbooks: Textbook[]
  ): Promise<Question[]> {
    const questions: Question[] = [];
    const batchSize = 3;
    const totalBatches = Math.ceil(typeConfig.count / batchSize);

    for (let batch = 0; batch < totalBatches; batch++) {
      const batchCount = Math.min(
        batchSize,
        typeConfig.count - batch * batchSize
      );

      const keywords = this.extractKeywords(textbooks);
      const relevantChunks = pdfParserService.getRelevantChunks(
        textbooks,
        keywords,
        10
      );

      const systemPrompt = promptService.buildSystemPrompt(textbooks);
      const context = promptService.buildRelevantChunksContext(relevantChunks);
      const generationPrompt = promptService.buildQuestionGenerationPrompt(
        typeConfig.type,
        batchCount,
        typeConfig.customDescription
      );

      const userMessage = `${context}\n\n${generationPrompt}`;

      try {
        const response = await webLLMService.generateResponse(
          systemPrompt,
          userMessage
        );

        const batchQuestions = this.parseQuestionsFromResponse(
          response,
          typeConfig.type
        );

        questions.push(...batchQuestions);
      } catch (error) {
        console.error('生成题目失败:', error);
      }
    }

    return questions.slice(0, typeConfig.count);
  }

  private parseQuestionsFromResponse(
    response: string,
    questionType: QuestionType
  ): Question[] {
    try {
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        return [];
      }

      const parsed = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.map((item: any, index: number) => ({
        id: this.generateId(),
        type: questionType,
        question: item.question || '',
        options: item.options,
        correctAnswer: item.correctAnswer || '',
        textbookReference: item.textbookReference,
        explanation: item.explanation,
      }));
    } catch (error) {
      console.error('解析题目失败:', error);
      return [];
    }
  }

  private extractKeywords(textbooks: Textbook[]): string[] {
    const koreanPattern = /[\uac00-\ud7af]+/g;
    const keywords: Set<string> = new Set();

    for (const textbook of textbooks) {
      for (const chunk of textbook.content) {
        const matches = chunk.content.match(koreanPattern);
        if (matches) {
          matches.forEach(match => {
            if (match.length >= 2) {
              keywords.add(match);
            }
          });
        }
      }
    }

    return Array.from(keywords).slice(0, 50);
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }
}

export const examGeneratorService = new ExamGeneratorService();
