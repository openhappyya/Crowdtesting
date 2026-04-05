import React, { useState, useRef } from 'react';
import { useAppStore } from '@/store/appStore';
import { Textbook } from '@/types';

const TextbookUpload: React.FC = () => {
  const { textbooks, uploadTextbook, removeTextbook, isLoading, error, clearError } = useAppStore();
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
  };

  const handleFiles = async (files: FileList) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        await uploadTextbook(file);
      }
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">上传教材</h3>
        
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 ${
            dragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            multiple
            onChange={handleFileInput}
            className="hidden"
          />
          <div className="text-4xl mb-3">📄</div>
          <p className="text-gray-700 font-medium mb-1">
            拖拽 PDF 文件到这里，或点击选择文件
          </p>
          <p className="text-sm text-gray-500">支持上传多个 PDF 文件</p>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={clearError}
              className="text-xs text-red-500 hover:text-red-700 mt-1"
            >
              关闭
            </button>
          </div>
        )}

        {isLoading && (
          <div className="mt-4 flex items-center space-x-2 text-primary-600">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary-600 border-t-transparent"></div>
            <span className="text-sm">正在解析教材...</span>
          </div>
        )}
      </div>

      {textbooks.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            已上传教材 ({textbooks.length})
          </h3>
          
          <div className="space-y-3">
            {textbooks.map((textbook) => (
              <TextbookItem
                key={textbook.id}
                textbook={textbook}
                onRemove={removeTextbook}
                formatDate={formatDate}
              />
            ))}
          </div>
        </div>
      )}

      {textbooks.length === 0 && (
        <div className="card text-center py-12">
          <div className="text-5xl mb-4">📚</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无教材</h3>
          <p className="text-gray-500">请上传 PDF 格式的韩语教材开始学习</p>
        </div>
      )}
    </div>
  );
};

interface TextbookItemProps {
  textbook: Textbook;
  onRemove: (id: string) => void;
  formatDate: (date: string) => string;
}

const TextbookItem: React.FC<TextbookItemProps> = ({ textbook, onRemove, formatDate }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between p-4 bg-gray-50">
        <div className="flex items-center space-x-3">
          <div className="text-2xl">📖</div>
          <div>
            <h4 className="font-medium text-gray-900">{textbook.name}</h4>
            <p className="text-sm text-gray-500">
              {textbook.content.length} 个内容块 · 上传于 {formatDate(textbook.uploadedAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="btn-secondary text-sm py-1 px-3"
          >
            {showDetails ? '收起' : '详情'}
          </button>
          <button
            onClick={() => onRemove(textbook.id)}
            className="btn-danger text-sm py-1 px-3"
          >
            删除
          </button>
        </div>
      </div>
      
      {showDetails && (
        <div className="p-4 border-t border-gray-200">
          <h5 className="text-sm font-medium text-gray-700 mb-2">内容预览（前3块）：</h5>
          <div className="space-y-2">
            {textbook.content.slice(0, 3).map((chunk) => (
              <div key={chunk.id} className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">第 {chunk.pageNumber} 页</p>
                <p className="text-sm text-gray-700 line-clamp-3">{chunk.content}</p>
              </div>
            ))}
          </div>
          {textbook.content.length > 3 && (
            <p className="text-sm text-gray-500 mt-2">
              ... 还有 {textbook.content.length - 3} 个内容块
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default TextbookUpload;
