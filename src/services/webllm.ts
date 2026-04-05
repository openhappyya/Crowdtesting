import * as webllm from '@mlc-ai/web-llm';
import { ModelStatus } from '@/types';

const DEFAULT_MODEL = 'Llama-3.2-1B-Instruct-q4f32_1-MLC-1k';

type ProgressCallback = (progress: number, message: string) => void;

class WebLLMService {
  private engine: webllm.MLCEngine | null = null;
  private status: ModelStatus = {
    isLoaded: false,
    isLoading: false,
    progress: 0,
    modelName: DEFAULT_MODEL,
  };

  getStatus(): ModelStatus {
    return { ...this.status };
  }

  getAvailableModels(): webllm.ModelRecord[] {
    return webllm.prebuiltAppConfig.model_list || [];
  }

  getAvailableModelIds(): string[] {
    return this.getAvailableModels().map(m => m.model_id || m.model);
  }

  async loadModel(
    modelId: string = DEFAULT_MODEL,
    onProgress?: ProgressCallback
  ): Promise<void> {
    if (this.status.isLoaded && this.status.modelName === modelId) {
      return;
    }

    if (this.status.isLoading) {
      throw new Error('模型正在加载中，请稍候...');
    }

    this.status = {
      ...this.status,
      isLoading: true,
      progress: 0,
      error: undefined,
      modelName: modelId,
    };

    try {
      const initProgressCallback = (report: webllm.InitProgressReport) => {
        const progress = report.progress * 100;
        this.status.progress = progress;
        onProgress?.(progress, report.text);
      };

      this.engine = new webllm.MLCEngine();
      
      await this.engine.reload(modelId, {
        initProgressCallback,
        context_window_size: 1024,
      });

      this.status = {
        ...this.status,
        isLoaded: true,
        isLoading: false,
        progress: 100,
      };
    } catch (error) {
      this.status = {
        ...this.status,
        isLoading: false,
        error: error instanceof Error ? error.message : '模型加载失败',
      };
      throw error;
    }
  }

  async generateResponse(
    systemPrompt: string,
    userMessage: string,
    onStream?: (text: string) => void
  ): Promise<string> {
    if (!this.engine || !this.status.isLoaded) {
      throw new Error('模型尚未加载，请先加载模型');
    }

    const messages: webllm.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ];

    if (onStream) {
      let fullResponse = '';
      const asyncChunkGenerator = this.engine.chat.completions.create({
        messages,
        stream: true,
        stream_options: { include_usage: true },
      });

      for await (const chunk of asyncChunkGenerator) {
        const content = chunk.choices[0]?.delta?.content || '';
        fullResponse += content;
        onStream(content);
      }

      return fullResponse;
    } else {
      const response = await this.engine.chat.completions.create({
        messages,
        stream: false,
      });

      return response.choices[0]?.message?.content || '';
    }
  }

  async unloadModel(): Promise<void> {
    if (this.engine) {
      await this.engine.unload();
      this.engine = null;
    }
    this.status = {
      isLoaded: false,
      isLoading: false,
      progress: 0,
      modelName: DEFAULT_MODEL,
    };
  }
}

export const webLLMService = new WebLLMService();
