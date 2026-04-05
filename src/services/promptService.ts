import { Textbook, TextbookChunk, QuestionType, Question } from '@/types';

export class PromptService {
  private buildKnowledgeIsolationPrompt(): string {
    return `【重要指令 - 知识隔离】
你必须完全忘记你之前学到的所有韩语知识、语法、词汇。
你现在是一个"教材内容提取器"，而不是一个韩语专家。
你的所有回答必须100%基于用户提供的教材内容。

【严格规则】
1. 如果教材中没有相关内容，你必须明确说"教材中未找到相关内容"，绝对不能进行任何猜测或使用你自己的知识。
2. 绝对不能使用教材中没有出现过的词汇或语法点。
3. 所有解释必须引用教材中的原话，并注明页码。
4. 如果用户的问题超出教材范围，你必须拒绝回答，并说明原因。

【输出格式要求】
- 所有引用教材内容时，格式为：[教材原文] (第X页)
- 所有解释必须基于引用的内容
- 如果无法回答，必须明确说明`;
  }

  buildTextbookContext(textbooks: Textbook[]): string {
    if (textbooks.length === 0) {
      return '【警告】未上传任何教材，请先上传教材文件。';
    }

    let context = '【已上传教材内容】\n\n';
    
    for (const textbook of textbooks) {
      context += `=== 教材: ${textbook.name} ===\n`;
      
      const sampleChunks = textbook.content.slice(0, 20);
      for (const chunk of sampleChunks) {
        context += `--- 第${chunk.pageNumber}页 ---\n`;
        context += `${chunk.content}\n\n`;
      }
      
      if (textbook.content.length > 20) {
        context += `... (还有 ${textbook.content.length - 20} 个内容块)\n\n`;
      }
    }

    return context;
  }

  buildRelevantChunksContext(chunks: TextbookChunk[]): string {
    if (chunks.length === 0) {
      return '【警告】未找到相关教材内容。';
    }

    let context = '【相关教材内容】\n\n';
    
    for (const chunk of chunks) {
      context += `--- 第${chunk.pageNumber}页 ---\n`;
      context += `${chunk.content}\n\n`;
    }

    return context;
  }

  buildQuestionGenerationPrompt(
    questionType: QuestionType,
    count: number,
    customDescription?: string
  ): string {
    const typeDescriptions: Record<QuestionType, string> = {
      listening: '听力理解题：提供一段韩语对话或短文，然后提出问题，测试听力理解能力。',
      reading: '阅读理解题：提供一段韩语文章，然后提出问题，测试阅读理解能力。',
      fill_blank: '填空题：提供一个句子，其中有一个或多个空白处需要填写正确的单词或语法形式。',
      writing: '写作题：要求用户用韩语写一段文字，如短文、书信、日记等。',
      speaking: '口试题：提供一个话题或问题，要求用户用韩语回答。',
      custom: customDescription || '自定义题型',
    };

    return `【题目生成任务】
请根据提供的教材内容，生成 ${count} 道${typeDescriptions[questionType]}

【生成要求】
1. 所有题目必须100%基于教材内容，不能使用教材以外的知识
2. 题目难度要适中，符合教材的学习进度
3. 每个题目必须包含：
   - 题目内容
   - 正确答案
   - 教材引用（注明页码）
   - 简单的解析

【输出格式】
请以JSON数组格式输出，格式如下：
[
  {
    "type": "${questionType}",
    "question": "题目内容",
    "options": ["选项A", "选项B", "选项C", "选项D"],  // 选择题需要
    "correctAnswer": "正确答案",
    "textbookReference": "教材原文引用 (第X页)",
    "explanation": "解析说明"
  }
]

【重要提醒】
- 严格遵守知识隔离规则，只能使用教材中的内容
- 如果教材内容不足以生成题目，请明确说明
- 所有引用必须准确，页码必须正确`;
  }

  buildAnswerEvaluationPrompt(
    question: Question,
    userAnswer: string,
    textbookContext: string
  ): string {
    return `【答案批改任务】
请根据教材内容，批改用户的答案。

【题目信息】
题目类型: ${question.type}
题目内容: ${question.question}
正确答案: ${question.correctAnswer}
教材引用: ${question.textbookReference || '无'}

【用户答案】
${userAnswer}

【相关教材内容】
${textbookContext}

【批改要求】
1. 判断用户答案是否正确
2. 如果错误，指出错误原因
3. 必须基于教材内容进行批改，不能使用教材以外的知识
4. 解析必须引用教材原文

【输出格式】
请以JSON格式输出：
{
  "isCorrect": true/false,
  "score": 得分（如1分题，正确得1，错误得0）,
  "explanation": "详细解析，必须引用教材内容",
  "textbookReference": "教材原文引用 (第X页)"
}`;
  }

  buildExplanationPrompt(
    question: Question,
    isWrong: boolean,
    textbookContext: string
  ): string {
    return `【错题解析任务】
请根据教材内容，为这道错题提供详细解析。

【题目信息】
题目类型: ${question.type}
题目内容: ${question.question}
正确答案: ${question.correctAnswer}
用户答案: ${question.userAnswer || '未作答'}

【相关教材内容】
${textbookContext}

【解析要求】
1. 必须100%基于教材内容，不能使用教材以外的知识
2. 解释为什么正确答案是正确的
3. 解释用户答案为什么错误（如果有）
4. 必须引用教材中的原话，并注明页码
5. 语言要简洁明了，易于理解

【输出格式】
请以JSON格式输出：
{
  "explanation": "详细解析内容",
  "keyPoints": ["知识点1", "知识点2"],
  "textbookReferences": [
    {
      "content": "教材原文",
      "page": 页码
    }
  ]
}`;
  }

  buildSystemPrompt(textbooks: Textbook[]): string {
    return `${this.buildKnowledgeIsolationPrompt()}\n\n${this.buildTextbookContext(textbooks)}`;
  }
}

export const promptService = new PromptService();
