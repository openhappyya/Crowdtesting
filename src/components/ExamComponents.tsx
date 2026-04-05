import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/appStore';
import { Exam, Question, QuestionType } from '@/types';

const ExamList: React.FC = () => {
  const navigate = useNavigate();
  const { examConfigs, exams, generateExam, startExam, isLoading, textbooks, modelStatus } = useAppStore();

  const canGenerate = textbooks.length > 0 && modelStatus.isLoaded;

  const handleGenerateExam = async (configId: string) => {
    await generateExam(configId);
  };

  const handleStartExam = (examId: string) => {
    startExam(examId);
    navigate('/exam');
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const pendingExams = exams.filter(e => !e.submittedAt);
  const completedExams = exams.filter(e => e.submittedAt);

  return (
    <div className="space-y-6">
      {!canGenerate && (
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

      {examConfigs.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">生成新试卷</h3>
          <div className="space-y-3">
            {examConfigs.map((config) => {
              const hasPendingExam = pendingExams.some(e => e.configId === config.id);
              return (
                <div key={config.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">{config.name}</h4>
                    <p className="text-sm text-gray-500">{config.totalQuestions} 道题目</p>
                  </div>
                  <button
                    onClick={() => handleGenerateExam(config.id)}
                    disabled={!canGenerate || isLoading}
                    className="btn-primary"
                  >
                    {isLoading ? '生成中...' : '生成试卷'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pendingExams.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">待完成的考试</h3>
          <div className="space-y-3">
            {pendingExams.map((exam) => {
              const config = examConfigs.find(c => c.id === exam.configId);
              return (
                <div key={exam.id} className="flex items-center justify-between p-4 border border-primary-200 rounded-lg bg-primary-50">
                  <div>
                    <h4 className="font-medium text-gray-900">{config?.name || '未命名考试'}</h4>
                    <p className="text-sm text-gray-500">
                      {exam.questions.length} 道题目 · 创建于 {formatDate(exam.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleStartExam(exam.id)}
                    className="btn-primary"
                  >
                    开始考试
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {completedExams.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">已完成的考试</h3>
          <div className="space-y-3">
            {completedExams.map((exam) => {
              const config = examConfigs.find(c => c.id === exam.configId);
              const percentage = exam.score !== undefined && exam.totalScore !== undefined
                ? Math.round((exam.score / exam.totalScore) * 100)
                : 0;
              return (
                <div key={exam.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">{config?.name || '未命名考试'}</h4>
                    <p className="text-sm text-gray-500">
                      得分：{exam.score}/{exam.totalScore} ({percentage}%)
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      startExam(exam.id);
                      navigate('/exam/results');
                    }}
                    className="btn-secondary"
                  >
                    查看结果
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {examConfigs.length === 0 && (
        <div className="card text-center py-12">
          <div className="text-5xl mb-4">📝</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无考试配置</h3>
          <p className="text-gray-500">请先创建考试配置</p>
        </div>
      )}
    </div>
  );
};

const ExamPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentExam, currentQuestionIndex, setCurrentQuestionIndex, answerQuestion, submitExam, isLoading } = useAppStore();
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  if (!currentExam) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500">没有正在进行的考试</p>
        <button
          onClick={() => navigate('/exams')}
          className="btn-primary mt-4"
        >
          返回考试列表
        </button>
      </div>
    );
  }

  if (currentExam.submittedAt) {
    return <ExamResults />;
  }

  const currentQuestion = currentExam.questions[currentQuestionIndex];
  const answeredCount = currentExam.questions.filter(q => q.userAnswer !== undefined).length;
  const progress = (answeredCount / currentExam.questions.length) * 100;

  const handleAnswer = (answer: string) => {
    answerQuestion(currentQuestion.id, answer);
  };

  const handleNext = () => {
    if (currentQuestionIndex < currentExam.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    await submitExam();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">考试进行中</h2>
          <span className="text-sm text-gray-500">
            第 {currentQuestionIndex + 1} / {currentExam.questions.length} 题
          </span>
        </div>
        
        <div className="progress-bar mb-6">
          <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {currentExam.questions.map((q, index) => (
            <button
              key={q.id}
              onClick={() => setCurrentQuestionIndex(index)}
              className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                index === currentQuestionIndex
                  ? 'bg-primary-600 text-white'
                  : q.userAnswer !== undefined
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>

      <QuestionCard
        question={currentQuestion}
        onAnswer={handleAnswer}
        userAnswer={currentQuestion.userAnswer}
      />

      <div className="flex justify-between">
        <button
          onClick={handlePrev}
          disabled={currentQuestionIndex === 0}
          className="btn-secondary"
        >
          上一题
        </button>
        
        {currentQuestionIndex === currentExam.questions.length - 1 ? (
          <button
            onClick={() => setShowConfirmSubmit(true)}
            className="btn-primary"
          >
            交卷
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="btn-primary"
          >
            下一题
          </button>
        )}
      </div>

      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">确认交卷</h3>
            <p className="text-gray-600 mb-6">
              已完成 {answeredCount} / {currentExam.questions.length} 道题目。
              {answeredCount < currentExam.questions.length && (
                <span className="text-red-500 block mt-2">
                  还有 {currentExam.questions.length - answeredCount} 道题目未作答！
                </span>
              )}
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowConfirmSubmit(false)}
                className="btn-secondary flex-1"
              >
                继续答题
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="btn-primary flex-1"
              >
                {isLoading ? '批改中...' : '确认交卷'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface QuestionCardProps {
  question: Question;
  onAnswer: (answer: string) => void;
  userAnswer?: string;
}

const QuestionCard: React.FC<QuestionCardProps> = ({ question, onAnswer, userAnswer }) => {
  const getTypeLabel = (type: QuestionType): string => {
    const labels: Record<QuestionType, string> = {
      listening: '听力理解',
      reading: '阅读理解',
      fill_blank: '填空',
      writing: '写作',
      speaking: '口语',
      custom: '自定义',
    };
    return labels[type];
  };

  const handleOptionClick = (option: string) => {
    onAnswer(option);
  };

  return (
    <div className="card">
      <div className="flex items-center space-x-2 mb-4">
        <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded">
          {getTypeLabel(question.type)}
        </span>
        {question.textbookReference && (
          <span className="text-xs text-gray-500">
            来自：{question.textbookReference}
          </span>
        )}
      </div>

      <div className="text-lg text-gray-900 mb-6 whitespace-pre-wrap">
        {question.question}
      </div>

      {question.options && question.options.length > 0 ? (
        <div className="space-y-3">
          {question.options.map((option, index) => {
            const optionLabel = String.fromCharCode(65 + index);
            const isSelected = userAnswer === option;
            return (
              <button
                key={index}
                onClick={() => handleOptionClick(option)}
                className={`w-full p-4 text-left rounded-lg border-2 transition-colors ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                }`}
              >
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full mr-3 ${
                  isSelected ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {optionLabel}
                </span>
                {option}
              </button>
            );
          })}
        </div>
      ) : (
        <textarea
          value={userAnswer || ''}
          onChange={(e) => onAnswer(e.target.value)}
          placeholder="请输入你的答案..."
          className="input h-32 resize-none"
        />
      )}
    </div>
  );
};

const ExamResults: React.FC = () => {
  const navigate = useNavigate();
  const { currentExam, examConfigs } = useAppStore();
  const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);

  if (!currentExam || !currentExam.submittedAt) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500">没有考试结果</p>
        <button
          onClick={() => navigate('/exams')}
          className="btn-primary mt-4"
        >
          返回考试列表
        </button>
      </div>
    );
  }

  const config = examConfigs.find(c => c.id === currentExam.configId);
  const correctCount = currentExam.questions.filter(q => q.isCorrect).length;
  const wrongCount = currentExam.questions.filter(q => q.isCorrect === false).length;
  const percentage = currentExam.score !== undefined && currentExam.totalScore !== undefined
    ? Math.round((currentExam.score / currentExam.totalScore) * 100)
    : 0;

  const getScoreColor = (score: number): string => {
    if (score >= 90) return 'text-green-600';
    if (score >= 80) return 'text-blue-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {config?.name || '考试'} 结果
        </h2>
        <p className="text-gray-500 mb-6">
          完成时间：{new Date(currentExam.submittedAt).toLocaleString('zh-CN')}
        </p>
        
        <div className={`text-6xl font-bold mb-4 ${getScoreColor(percentage)}`}>
          {percentage}%
        </div>
        
        <div className="flex justify-center space-x-8">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{correctCount}</div>
            <div className="text-sm text-gray-500">正确</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{wrongCount}</div>
            <div className="text-sm text-gray-500">错误</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-600">{currentExam.questions.length}</div>
            <div className="text-sm text-gray-500">总计</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-bold text-gray-900 mb-4">题目详情</h3>
        <div className="space-y-3">
          {currentExam.questions.map((question, index) => (
            <div key={question.id}>
              <button
                onClick={() => setSelectedQuestion(selectedQuestion === index ? null : index)}
                className={`w-full p-4 text-left rounded-lg border transition-colors ${
                  question.isCorrect
                    ? 'border-green-200 bg-green-50 hover:bg-green-100'
                    : 'border-red-200 bg-red-50 hover:bg-red-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-medium ${
                      question.isCorrect ? 'bg-green-500' : 'bg-red-500'
                    }`}>
                      {question.isCorrect ? '✓' : '✗'}
                    </span>
                    <span className="font-medium text-gray-900">
                      第 {index + 1} 题
                    </span>
                  </div>
                  <span className="text-gray-400">
                    {selectedQuestion === index ? '收起' : '展开'}
                  </span>
                </div>
              </button>
              
              {selectedQuestion === index && (
                <div className="p-4 border border-t-0 border-gray-200 rounded-b-lg bg-white">
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-500 mb-1">题目</h4>
                    <p className="text-gray-900 whitespace-pre-wrap">{question.question}</p>
                  </div>
                  
                  {question.options && question.options.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2">选项</h4>
                      <div className="space-y-1">
                        {question.options.map((option, optIndex) => {
                          const isCorrect = option === question.correctAnswer;
                          const isUserAnswer = option === question.userAnswer;
                          return (
                            <div
                              key={optIndex}
                              className={`p-2 rounded ${
                                isCorrect
                                  ? 'bg-green-100 text-green-800'
                                  : isUserAnswer && !isCorrect
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-50 text-gray-700'
                              }`}
                            >
                              {String.fromCharCode(65 + optIndex)}. {option}
                              {isCorrect && <span className="ml-2 text-green-600">✓ 正确答案</span>}
                              {isUserAnswer && !isCorrect && <span className="ml-2 text-red-600">✗ 你的答案</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  
                  {!question.options && (
                    <>
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-500 mb-1">你的答案</h4>
                        <p className={`p-2 rounded ${question.isCorrect ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                          {question.userAnswer || '未作答'}
                        </p>
                      </div>
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-500 mb-1">正确答案</h4>
                        <p className="p-2 rounded bg-green-50 text-green-800">
                          {question.correctAnswer}
                        </p>
                      </div>
                    </>
                  )}
                  
                  {question.explanation && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-1">解析</h4>
                      <p className="text-gray-700 whitespace-pre-wrap">{question.explanation}</p>
                    </div>
                  )}
                  
                  {question.textbookReference && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <h4 className="text-sm font-medium text-blue-800 mb-1">📚 教材引用</h4>
                      <p className="text-sm text-blue-700">{question.textbookReference}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          onClick={() => navigate('/exams')}
          className="btn-primary"
        >
          返回考试列表
        </button>
      </div>
    </div>
  );
};

export { ExamList, ExamPage, ExamResults };
