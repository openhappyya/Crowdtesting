import React, { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '@/store/appStore';
import { webLLMService } from '@/services/webllm';
import * as webllm from '@mlc-ai/web-llm';

const formatVRAM = (bytes: number): string => {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
  }
  return `${bytes} B`;
};

const getModelLabel = (modelId: string): string => {
  const lowerId = modelId.toLowerCase();
  
  if (lowerId.includes('llama')) {
    if (lowerId.includes('3.2')) return 'Llama 3.2';
    if (lowerId.includes('3.1')) return 'Llama 3.1';
    if (lowerId.includes('3')) return 'Llama 3';
    return 'Llama';
  }
  if (lowerId.includes('qwen')) return 'Qwen';
  if (lowerId.includes('phi')) return 'Phi';
  if (lowerId.includes('gemma')) return 'Gemma';
  if (lowerId.includes('mistral')) return 'Mistral';
  if (lowerId.includes('tinyllama')) return 'TinyLlama';
  
  return modelId.split('-')[0];
};

const getModelSize = (modelId: string): string => {
  const match = modelId.match(/-(\d+\.?\d*)B-/i);
  if (match) {
    return `${match[1]}B`;
  }
  return '?';
};

const getQuantization = (modelId: string): string => {
  if (modelId.includes('q4f32')) return 'Q4';
  if (modelId.includes('q4f16')) return 'Q4F16';
  if (modelId.includes('q3f16')) return 'Q3';
  if (modelId.includes('q0f32')) return 'FP32';
  return 'Q4';
};

const ModelLoader: React.FC = () => {
  const { modelStatus, loadModel, isLoading, error, clearError } = useAppStore();
  const [loadingMessage, setLoadingMessage] = useState('准备加载模型...');
  
  const availableModels = useMemo(() => {
    const models = webLLMService.getAvailableModels();
    
    const smallModels = models.filter(m => {
      const vram = m.estimated_vram_bytes || 0;
      const modelId = m.model_id || m.model;
      const lowerId = modelId.toLowerCase();
      
      return (
        vram <= 2 * 1024 * 1024 * 1024 ||
        lowerId.includes('1b') ||
        lowerId.includes('0.5b') ||
        lowerId.includes('tinyllama') ||
        lowerId.includes('phi-2') ||
        lowerId.includes('phi-3.5')
      );
    });

    if (smallModels.length > 0) {
      return smallModels;
    }

    return models.slice(0, 10);
  }, []);

  const [selectedModel, setSelectedModel] = useState<string>(() => {
    if (availableModels.length > 0) {
      const defaultModel = availableModels.find(m => {
        const modelId = m.model_id || m.model;
        const lowerId = modelId.toLowerCase();
        return (
          lowerId.includes('llama-3.2') && 
          lowerId.includes('1b') &&
          lowerId.includes('q4f32')
        );
      });
      
      if (defaultModel) {
        return defaultModel.model_id || defaultModel.model;
      }
      
      return availableModels[0].model_id || availableModels[0].model;
    }
    return 'Llama-3.2-1B-Instruct-q4f32_1-MLC-1k';
  });

  useEffect(() => {
    if (error) {
      const timer = setTimeout(clearError, 10000);
      return () => clearTimeout(timer);
    }
  }, [error, clearError]);

  const handleLoadModel = async () => {
    await loadModel(selectedModel, (progress, message) => {
      setLoadingMessage(message);
    });
  };

  if (modelStatus.isLoaded) {
    return (
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 text-xl">✓</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">AI 模型已就绪</h3>
              <p className="text-sm text-gray-500">{modelStatus.modelName}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
              已加载
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-medium text-gray-900 mb-4">AI 模型加载</h3>
      
      <p className="text-sm text-gray-600 mb-4">
        首次使用需要下载 AI 模型，模型将缓存到浏览器本地，后续使用无需重新下载。
      </p>

      {availableModels.length > 0 && !modelStatus.isLoading && (
        <div className="mb-4">
          <label className="label">选择模型</label>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
            {availableModels.map((model) => {
              const modelId = model.model_id || model.model;
              const isSelected = selectedModel === modelId;
              const vram = model.estimated_vram_bytes || 0;
              
              return (
                <label
                  key={modelId}
                  className={`flex items-start p-3 border rounded-lg cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="model"
                    value={modelId}
                    checked={isSelected}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="mt-1 mr-3"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="font-medium text-gray-900">
                        {getModelLabel(modelId)} {getModelSize(modelId)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                          {getQuantization(modelId)}
                        </span>
                        {vram > 0 && (
                          <span className="text-xs text-gray-500">
                            {formatVRAM(vram)} VRAM
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {modelId}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {availableModels.length === 0 && !modelStatus.isLoading && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-700">
            ⚠️ 无法获取预定义模型列表，将使用默认模型：Llama-3.2-1B-Instruct
          </p>
        </div>
      )}

      {modelStatus.isLoading ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">{loadingMessage}</span>
            <span className="text-primary-600 font-medium">{Math.round(modelStatus.progress)}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${modelStatus.progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500">
            ⚠️ 下载过程中请勿关闭页面，模型较大可能需要较长时间
          </p>
        </div>
      ) : (
        <button
          onClick={handleLoadModel}
          disabled={isLoading}
          className="btn-primary w-full"
        >
          {isLoading ? '加载中...' : '下载并加载 AI 模型'}
        </button>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <h4 className="text-sm font-medium text-red-800 mb-1">加载失败</h4>
          <p className="text-sm text-red-600">{error}</p>
          <div className="mt-2 text-xs text-red-500">
            <p>💡 可能的解决方案：</p>
            <ul className="list-disc list-inside mt-1 space-y-1">
              <li>检查网络连接</li>
              <li>尝试使用 Chrome 或 Edge 浏览器</li>
              <li>确保浏览器支持 WebGPU（Chrome 113+ / Edge 113+）</li>
              <li>尝试选择更小的模型</li>
              <li>清除浏览器缓存后重试</li>
            </ul>
          </div>
          <button
            onClick={clearError}
            className="text-xs text-red-500 hover:text-red-700 mt-2"
          >
            关闭提示
          </button>
        </div>
      )}

      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-medium text-blue-800 mb-2">💡 提示</h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• 推荐使用 Chrome 或 Edge 浏览器以获得最佳体验</li>
          <li>• 需要支持 WebGPU 的显卡加速（Chrome 113+ / Edge 113+）</li>
          <li>• 模型下载时间取决于网络速度，请耐心等待</li>
          <li>• 模型会缓存到浏览器，下次打开无需重新下载</li>
          <li>• 建议选择 1B 或更小的模型以获得更快的加载速度</li>
        </ul>
      </div>
    </div>
  );
};

export default ModelLoader;
