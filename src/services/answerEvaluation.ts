import { Question, Textbook } from '@/types';
import { webLLMService } from './webllm';
import { promptService } from './promptService';
import { pdfParserService } from './pdfParser';

interface EvaluationResult {
  isCorrect: boolean;
  score: number;
  explanation: string;
  textbookReference?: string;
}

interface DetailedExplanation {
  explanation: string;
  keyPoints: string[];
  textbookReferences: {
    content: string;
    page: number;
  }[];
}

class AnswerEvaluationService {
  async evaluateAnswer(
    question: Question,
    userAnswer: string,
    textbooks: Textbook[]
  ): Promise<EvaluationResult> {
    if (!webLLMService.getStatus().isLoaded) {
      return this.fallbackEvaluate(question, userAnswer);
    }

    const keywords = this.extractKeywordsFromQuestion(question);
    const relevantChunks = pdfParserService.getRelevantChunks(
      textbooks,
      keywords,
      5
    );

    const systemPrompt = promptService.buildSystemPrompt(textbooks);
    const context = promptService.buildRelevantChunksContext(relevantChunks);
    const evaluationPrompt = promptService.buildAnswerEvaluationPrompt(
      question,
      userAnswer,
      context
    );

    try {
      const response = await webLLMService.generateResponse(
        systemPrompt,
        evaluationPrompt
      );

      return this.parseEvaluationResponse(response);
    } catch (error) {
      console.error('AI批改失败，使用备用方案:', error);
      return this.fallbackEvaluate(question, userAnswer);
    }
  }

  private fallbackEvaluate(
    question: Question,
    userAnswer: string
  ): EvaluationResult {
    const normalizedUserAnswer = userAnswer.trim().toLowerCase();
    const normalizedCorrectAnswer = question.correctAnswer.trim().toLowerCase();

    if (question.options && question.options.length > 0) {
      const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;
      return {
        isCorrect,
        score: isCorrect ? 1 : 0,
        explanation: isCorrect 
          ? '答案正确！' 
          : `答案错误。正确答案是：${question.correctAnswer}`,
        textbookReference: question.textbookReference,
      };
    }

    const similarity = this.calculateSimilarity(
      normalizedUserAnswer,
      normalizedCorrectAnswer
    );

    const isCorrect = similarity >= 0.7;

    return {
      isCorrect,
      score: isCorrect ? 1 : 0,
      explanation: isCorrect
        ? '答案基本正确！'
        : `答案可能有误。参考答案：${question.correctAnswer}`,
      textbookReference: question.textbookReference,
    };
  }

  private calculateSimilarity(str1: string, str2: string): number {
    if (str1 === str2) return 1;
    if (str1.length === 0 || str2.length === 0) return 0;

    const set1 = new Set(str1.split(''));
    const set2 = new Set(str2.split(''));
    
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
  }

  private parseEvaluationResponse(response: string): EvaluationResult {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {
          isCorrect: false,
          score: 0,
          explanation: response,
        };
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return {
        isCorrect: parsed.isCorrect === true,
        score: typeof parsed.score === 'number' ? parsed.score : (parsed.isCorrect ? 1 : 0),
        explanation: parsed.explanation || '',
        textbookReference: parsed.textbookReference,
      };
    } catch (error) {
      console.error('解析批改结果失败:', error);
      return {
        isCorrect: false,
        score: 0,
        explanation: response,
      };
    }
  }

  async getDetailedExplanation(
    question: Question,
    isWrong: boolean,
    textbooks: Textbook[]
  ): Promise<DetailedExplanation> {
    if (!webLLMService.getStatus().isLoaded) {
      return {
        explanation: question.explanation || '暂无详细解析',
        keyPoints: [],
        textbookReferences: question.textbookReference 
          ? [{ content: question.textbookReference, page: 0 }]
          : [],
      };
    }

    const keywords = this.extractKeywordsFromQuestion(question);
    const relevantChunks = pdfParserService.getRelevantChunks(
      textbooks,
      keywords,
      5
    );

    const systemPrompt = promptService.buildSystemPrompt(textbooks);
    const context = promptService.buildRelevantChunksContext(relevantChunks);
    const explanationPrompt = promptService.buildExplanationPrompt(
      question,
      isWrong,
      context
    );

    try {
      const response = await webLLMService.generateResponse(
        systemPrompt,
        explanationPrompt
      );

      return this.parseExplanationResponse(response, question);
    } catch (error) {
      console.error('生成解析失败:', error);
      return {
        explanation: question.explanation || '暂无详细解析',
        keyPoints: [],
        textbookReferences: question.textbookReference 
          ? [{ content: question.textbookReference, page: 0 }]
          : [],
      };
    }
  }

  private parseExplanationResponse(
    response: string,
    question: Question
  ): DetailedExplanation {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {
          explanation: response,
          keyPoints: [],
          textbookReferences: question.textbookReference 
            ? [{ content: question.textbookReference, page: 0 }]
            : [],
        };
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return {
        explanation: parsed.explanation || question.explanation || '',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        textbookReferences: Array.isArray(parsed.textbookReferences) 
          ? parsed.textbookReferences 
          : (question.textbookReference 
              ? [{ content: question.textbookReference, page: 0 }]
              : []),
      };
    } catch (error) {
      console.error('解析详细解释失败:', error);
      return {
        explanation: response,
        keyPoints: [],
        textbookReferences: question.textbookReference 
          ? [{ content: question.textbookReference, page: 0 }]
          : [],
      };
    }
  }

  private extractKeywordsFromQuestion(question: Question): string[] {
    const koreanPattern = /[\uac00-\ud7af]+/g;
    const keywords: Set<string> = new Set();

    const allText = [
      question.question,
      question.correctAnswer,
      ...(question.options || []),
    ].join(' ');

    const matches = allText.match(koreanPattern);
    if (matches) {
      matches.forEach(match => {
        if (match.length >= 2) {
          keywords.add(match);
        }
      });
    }

    return Array.from(keywords);
  }
}

export const answerEvaluationService = new AnswerEvaluationService();
