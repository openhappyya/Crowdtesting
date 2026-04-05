import React from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/store/appStore';
import ModelLoader from './ModelLoader';

const HomePage: React.FC = () => {
  const { textbooks, examConfigs, exams, examHistory, modelStatus } = useAppStore();

  const quickActions = [
    {
      icon: '📚',
      title: '上传教材',
      description: '上传 PDF 格式的韩语教材',
      path: '/textbooks',
      disabled: false,
      count: textbooks.length,
      countLabel: '已上传',
    },
    {
      icon: '⚙️',
      title: '创建考试',
      description: '配置题型和题目数量',
      path: '/exam-configs',
      disabled: textbooks.length === 0 || !modelStatus.isLoaded,
      count: examConfigs.length,
      countLabel: '已配置',
    },
    {
      icon: '📝',
      title: '开始考试',
      description: '生成并完成模拟考试',
      path: '/exams',
      disabled: examConfigs.length === 0,
      count: exams.filter(e => !e.submittedAt).length,
      countLabel: '待完成',
    },
    {
      icon: '📊',
      title: '查看历史',
      description: '查看考试记录和进步情况',
      path: '/history',
      disabled: examHistory.length === 0,
      count: examHistory.length,
      countLabel: '已完成',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="text-center py-8">
        <div className="text-6xl mb-4">🇰🇷</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          韩语期末模拟考试与智能刷题系统
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          纯前端本地大模型版 - 无需后端服务器，所有数据保存在浏览器本地，
          支持离线运行，完全免费
        </p>
      </div>

      <ModelLoader />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {quickActions.map((action) => (
          <Link
            key={action.path}
            to={action.path}
            className={`card block transition-all duration-200 ${
              action.disabled
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:shadow-md hover:border-primary-300'
            }`}
            onClick={(e) => {
              if (action.disabled) {
                e.preventDefault();
              }
            }}
          >
            <div className="flex items-start space-x-4">
              <div className="text-4xl">{action.icon}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">
                    {action.title}
                  </h3>
                  {action.count > 0 && (
                    <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded-full">
                      {action.count} {action.countLabel}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {action.description}
                </p>
                {action.disabled && (
                  <p className="text-xs text-yellow-600 mt-2">
                    ⚠️ 需要先完成前置步骤
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="card bg-blue-50 border-blue-200">
        <h3 className="text-lg font-medium text-blue-900 mb-3">💡 使用指南</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">快速开始</h4>
            <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
              <li>等待 AI 模型下载完成（首次使用）</li>
              <li>上传 PDF 格式的韩语教材</li>
              <li>创建考试配置，选择题型和数量</li>
              <li>生成试卷并开始考试</li>
              <li>交卷后查看结果和解析</li>
            </ol>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">核心特性</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>✅ 纯前端运行，无需后端服务器</li>
              <li>✅ 本地大模型，保护隐私</li>
              <li>✅ 所有数据保存在浏览器本地</li>
              <li>✅ 支持离线使用</li>
              <li>✅ 完全免费，无需 API Key</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="card bg-yellow-50 border-yellow-200">
        <h3 className="text-lg font-medium text-yellow-900 mb-3">⚠️ 重要说明</h3>
        <div className="text-sm text-yellow-800 space-y-2">
          <p>
            <strong>知识隔离原则：</strong>系统严格遵循知识隔离原则，AI 模型只会使用您上传的教材内容。
            如果教材中没有相关内容，系统不会进行任何猜测。
          </p>
          <p>
            <strong>教材锚定：</strong>所有题目生成和答案解析都必须 100% 基于您上传的教材。
            解析会引用教材中的原话，并注明页码。
          </p>
          <p>
            <strong>数据安全：</strong>所有数据（教材、考试记录、答案）都保存在您的浏览器本地存储中，
            不会上传到任何服务器。清除浏览器数据会导致数据丢失。
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
