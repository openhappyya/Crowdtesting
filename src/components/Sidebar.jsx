import React, { useState } from 'react';
import { STAGE_THEMES, DANCER_STATES } from '../constants';
import './Sidebar.scss';

const Sidebar = ({
  dancers,
  selectedDancerId,
  theme,
  showGrid,
  onAddDancer,
  onRemoveDancer,
  onDancerSelect,
  onDancerUpdate,
  onThemeChange,
  onToggleGrid,
  onReset,
  onMirror,
  isCollapsed,
  onToggleCollapse
}) => {
  const [editingDancerId, setEditingDancerId] = useState(null);
  const [editName, setEditName] = useState('');

  const selectedDancer = dancers.find(d => d.id === selectedDancerId);

  const handleNameEdit = (dancer) => {
    setEditingDancerId(dancer.id);
    setEditName(dancer.name);
  };

  const handleNameSave = () => {
    if (editingDancerId && editName.trim()) {
      onDancerUpdate(editingDancerId, { name: editName.trim() });
    }
    setEditingDancerId(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleNameSave();
    } else if (e.key === 'Escape') {
      setEditingDancerId(null);
    }
  };

  return (
    <div className={`sidebar bg-gray-800 text-white flex flex-col transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-72'}`}>
      <div className="sidebar-header p-4 border-b border-gray-700 flex items-center justify-between flex-shrink-0">
        {!isCollapsed && (
          <h2 className="text-lg font-bold text-purple-400">控制面板</h2>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          title={isCollapsed ? '展开' : '收起'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isCollapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7m8 14l-7-7 7-7"} />
          </svg>
        </button>
      </div>

      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
          <div className="p-4 border-b border-gray-700">
            <h3 className="text-sm font-semibold text-gray-400 mb-3">全局设置</h3>
            
            <div className="mb-4">
              <label className="text-sm text-gray-300 mb-2 block">舞台主题</label>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(STAGE_THEMES).map(([key, value]) => (
                  <button
                    key={key}
                    onClick={() => onThemeChange(key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                      theme === key 
                        ? 'bg-purple-600 text-white' 
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {value.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={onToggleGrid}
                  className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-300">显示网格</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onReset}
                className="flex-1 px-3 py-2 bg-red-600 hover:bg-red-700 rounded text-sm font-medium transition-colors"
              >
                重置队形
              </button>
              <button
                onClick={onMirror}
                className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium transition-colors"
              >
                镜像翻转
              </button>
            </div>
          </div>

          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-400">舞者列表</h3>
              <button
                onClick={onAddDancer}
                className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-xs font-medium transition-colors"
              >
                + 添加
              </button>
            </div>

            <div className="space-y-2">
              {dancers.map(dancer => (
                <div
                  key={dancer.id}
                  className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-all ${
                    dancer.id === selectedDancerId
                      ? 'bg-purple-600/30 border border-purple-500'
                      : 'bg-gray-700/50 hover:bg-gray-700'
                  }`}
                  onClick={() => onDancerSelect(dancer.id)}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ backgroundColor: dancer.color }}
                  >
                    {dancer.number}
                  </div>
                  
                  {editingDancerId === dancer.id ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={handleNameSave}
                      onKeyDown={handleKeyDown}
                      className="flex-1 bg-gray-600 text-white text-sm px-2 py-1 rounded outline-none focus:ring-2 focus:ring-purple-500 min-w-0"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="flex-1 text-sm truncate">{dancer.name}</span>
                  )}

                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNameEdit(dancer);
                      }}
                      className="p-1 hover:bg-gray-600 rounded transition-colors"
                      title="编辑名称"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDancer(dancer.id);
                      }}
                      className="p-1 hover:bg-red-600 rounded transition-colors text-red-400"
                      title="删除"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedDancer && (
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-400 mb-3">舞者属性</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">状态</label>
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(DANCER_STATES).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => onDancerUpdate(selectedDancer.id, { state: key })}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                          selectedDancer.state === key
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {value.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm text-gray-300 mb-1 block">
                    朝向: {Math.round(selectedDancer.rotation)}°
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={selectedDancer.rotation}
                    onChange={(e) => onDancerUpdate(selectedDancer.id, { rotation: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>0°</span>
                    <span>90°</span>
                    <span>180°</span>
                    <span>270°</span>
                    <span>360°</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm text-gray-300 mb-1 block">位置</label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-xs text-gray-500">X</span>
                      <input
                        type="number"
                        value={Math.round(selectedDancer.x)}
                        onChange={(e) => onDancerUpdate(selectedDancer.id, { x: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-gray-700 text-white text-sm px-2 py-1 rounded outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Y</span>
                      <input
                        type="number"
                        value={Math.round(selectedDancer.y)}
                        onChange={(e) => onDancerUpdate(selectedDancer.id, { y: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-gray-700 text-white text-sm px-2 py-1 rounded outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Sidebar;
