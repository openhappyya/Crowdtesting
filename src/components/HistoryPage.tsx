import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/appStore';

const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { examHistory, exams, examConfigs, startExam, clearAllData } = useAppStore();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getScoreColor = (percentage: number): string => {
    if (percentage >= 90) return 'text-green-600 bg-green-100';
    if (percentage >= 80) return 'text-blue-600 bg-blue-100';
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getScoreLabel = (percentage: number): string => {
    if (percentage >= 90) return '优秀';
    if (percentage >= 80) return '良好';
    if (percentage >= 60) return '及格';
    return '不及格';
  };

  const handleViewExam = (examId: string) => {
    const exam = exams.find(e => e.id === examId);
    if (exam) {
      startExam(examId);
      navigate('/exam/results');
    }
  };

  const handleClearAll = () => {
    if (confirm('确定要清除所有数据吗？此操作不可恢复！')) {
      clearAllData();
      setShowClearConfirm(false);
    }
  };

  const stats = {
    totalExams: examHistory.length,
    averageScore: examHistory.length > 0
      ? Math.round(examHistory.reduce((sum, h) => sum + h.percentage, 0) / examHistory.length)
      : 0,
    bestScore: examHistory.length > 0
      ? Math.max(...examHistory.map(h => h.percentage))
      : 0,
    passRate: examHistory.length > 0
      ? Math.round((examHistory.filter(h => h.percentage >= 60).length / examHistory.length) * 100)
      : 0,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-3xl font-bold text-primary-600">{stats.totalExams}</div>
          <div className="text-sm text-gray-500 mt-1">总考试次数</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-green-600">{stats.averageScore}%</div>
          <div className="text-sm text-gray-500 mt-1">平均分数</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.bestScore}%</div>
          <div className="text-sm text-gray-500 mt-1">最高分</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-yellow-600">{stats.passRate}%</div>
          <div className="text-sm text-gray-500 mt-1">及格率</div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">考试历史记录</h3>
          {examHistory.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="text-sm text-red-500 hover:text-red-700"
            >
              清除所有数据
            </button>
          )}
        </div>

        {examHistory.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">📊</div>
            <h4 className="text-lg font-medium text-gray-900 mb-2">暂无考试记录</h4>
            <p className="text-gray-500">完成考试后，记录将显示在这里</p>
          </div>
        ) : (
          <div className="space-y-3">
            {examHistory
              .slice()
              .reverse()
              .map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center ${getScoreColor(record.percentage)}`}>
                      <span className="text-xl font-bold">{record.percentage}%</span>
                      <span className="text-xs">{getScoreLabel(record.percentage)}</span>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{record.examName}</h4>
                      <p className="text-sm text-gray-500">
                        得分：{record.score}/{record.totalScore} · 
                        正确 {record.correctCount}/{record.questionCount} 题
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(record.completedAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleViewExam(record.examId)}
                    className="btn-secondary"
                  >
                    查看详情
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {showClearConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">确认清除数据</h3>
            <p className="text-gray-600 mb-6">
              此操作将清除所有数据，包括：
            </p>
            <ul className="text-sm text-gray-600 mb-6 space-y-1">
              <li>• 已上传的教材</li>
              <li>• 考试配置</li>
              <li>• 生成的试卷</li>
              <li>• 考试历史记录</li>
            </ul>
            <p className="text-red-600 text-sm mb-6">
              ⚠️ 此操作不可恢复！
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="btn-secondary flex-1"
              >
                取消
              </button>
              <button
                onClick={handleClearAll}
                className="btn-danger flex-1"
              >
                确认清除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
