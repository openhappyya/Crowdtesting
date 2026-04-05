import React, { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { QuestionType, QuestionTypeConfig, ExamConfig } from '@/types';

const QUESTION_TYPES: { type: QuestionType; label: string; description: string }[] = [
  { type: 'listening', label: '听力理解', description: '测试听力理解能力' },
  { type: 'reading', label: '阅读理解', description: '测试阅读理解能力' },
  { type: 'fill_blank', label: '填空', description: '测试词汇和语法掌握' },
  { type: 'writing', label: '写作', description: '测试写作能力' },
  { type: 'speaking', label: '口语', description: '测试口语表达能力' },
  { type: 'custom', label: '自定义', description: '自定义题型' },
];

const ExamConfigCreator: React.FC = () => {
  const { examConfigs, createExamConfig, removeExamConfig, textbooks, modelStatus } = useAppStore();
  const [configName, setConfigName] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<QuestionTypeConfig[]>([]);
  const [customDescription, setCustomDescription] = useState('');

  const addQuestionType = (type: QuestionType) => {
    const existing = selectedTypes.find(t => t.type === type);
    if (existing) {
      setSelectedTypes(selectedTypes.map(t =>
        t.type === type ? { ...t, count: t.count + 1 } : t
      ));
    } else {
      setSelectedTypes([
        ...selectedTypes,
        {
          type,
          count: 1,
          customDescription: type === 'custom' ? customDescription : undefined,
        },
      ]);
    }
  };

  const updateQuestionCount = (type: QuestionType, count: number) => {
    if (count <= 0) {
      setSelectedTypes(selectedTypes.filter(t => t.type !== type));
    } else {
      setSelectedTypes(selectedTypes.map(t =>
        t.type === type ? { ...t, count } : t
      ));
    }
  };

  const handleCreateConfig = () => {
    if (!configName.trim()) {
      alert('请输入配置名称');
      return;
    }
    if (selectedTypes.length === 0) {
      alert('请至少选择一种题型');
      return;
    }

    createExamConfig({
      name: configName,
      questionTypes: selectedTypes,
      totalQuestions: selectedTypes.reduce((sum, t) => sum + t.count, 0),
    });

    setConfigName('');
    setSelectedTypes([]);
    setCustomDescription('');
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const canCreateConfig = textbooks.length > 0 && modelStatus.isLoaded;

  return (
    <div className="space-y-6">
      {!canCreateConfig && (
        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <h4 className="font-medium text-yellow-800">需要准备</h4>
              <p className="text-sm text-yellow-700">
                {textbooks.length === 0 && '请先上传教材文件。'}
                {!modelStatus.isLoaded && '请先加载 AI 模型。'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">创建考试配置</h3>
        
        <div className="space-y-4">
          <div>
            <label className="label">配置名称</label>
            <input
              type="text"
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              placeholder="例如：世宗韩语 3A 期中考试"
              className="input"
              disabled={!canCreateConfig}
            />
          </div>

          <div>
            <label className="label">选择题型</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {QUESTION_TYPES.map((qt) => (
                <button
                  key={qt.type}
                  onClick={() => addQuestionType(qt.type)}
                  disabled={!canCreateConfig}
                  className="p-3 border border-gray-200 rounded-lg text-left hover:border-primary-400 hover:bg-primary-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="font-medium text-gray-900">{qt.label}</div>
                  <div className="text-xs text-gray-500">{qt.description}</div>
                  {selectedTypes.find(t => t.type === qt.type) && (
                    <div className="mt-1 text-xs text-primary-600 font-medium">
                      已选 {selectedTypes.find(t => t.type === qt.type)?.count} 题
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {selectedTypes.some(t => t.type === 'custom') && (
            <div>
              <label className="label">自定义题型描述</label>
              <textarea
                value={customDescription}
                onChange={(e) => {
                  setCustomDescription(e.target.value);
                  setSelectedTypes(selectedTypes.map(t =>
                    t.type === 'custom' ? { ...t, customDescription: e.target.value } : t
                  ));
                }}
                placeholder="描述自定义题型的要求，例如：'根据给出的韩语句子，翻译成中文'"
                className="input h-24 resize-none"
                disabled={!canCreateConfig}
              />
            </div>
          )}

          {selectedTypes.length > 0 && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">已选题型</h4>
              <div className="space-y-2">
                {selectedTypes.map((config) => {
                  const qt = QUESTION_TYPES.find(t => t.type === config.type);
                  return (
                    <div key={config.type} className="flex items-center justify-between">
                      <span className="text-gray-700">{qt?.label}</span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateQuestionCount(config.type, config.count - 1)}
                          className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-medium">{config.count}</span>
                        <button
                          onClick={() => updateQuestionCount(config.type, config.count + 1)}
                          className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200">
                <span className="text-sm text-gray-600">
                  总计：{selectedTypes.reduce((sum, t) => sum + t.count, 0)} 道题目
                </span>
              </div>
            </div>
          )}

          <button
            onClick={handleCreateConfig}
            disabled={!canCreateConfig || selectedTypes.length === 0 || !configName.trim()}
            className="btn-primary w-full"
          >
            创建配置
          </button>
        </div>
      </div>

      {examConfigs.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            已保存的配置 ({examConfigs.length})
          </h3>
          
          <div className="space-y-3">
            {examConfigs.map((config) => (
              <ExamConfigItem
                key={config.id}
                config={config}
                onRemove={removeExamConfig}
                formatDate={formatDate}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface ExamConfigItemProps {
  config: ExamConfig;
  onRemove: (id: string) => void;
  formatDate: (date: string) => string;
}

const ExamConfigItem: React.FC<ExamConfigItemProps> = ({ config, onRemove, formatDate }) => {
  const getTypeLabel = (type: QuestionType): string => {
    const labels: Record<QuestionType, string> = {
      listening: '听力',
      reading: '阅读',
      fill_blank: '填空',
      writing: '写作',
      speaking: '口语',
      custom: '自定义',
    };
    return labels[type];
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div>
          <h4 className="font-medium text-gray-900">{config.name}</h4>
          <p className="text-sm text-gray-500 mt-1">
            {config.totalQuestions} 道题目 · 创建于 {formatDate(config.createdAt)}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {config.questionTypes.map((qt) => (
              <span
                key={qt.type}
                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
              >
                {getTypeLabel(qt.type)} ×{qt.count}
              </span>
            ))}
          </div>
        </div>
        <button
          onClick={() => onRemove(config.id)}
          className="text-red-500 hover:text-red-700 text-sm"
        >
          删除
        </button>
      </div>
    </div>
  );
};

export default ExamConfigCreator;
