import React, { useState } from 'react';
import { generateId } from '../utils';
import './FormationBar.scss';

const FormationBar = ({
  formations,
  currentFormationId,
  dancers,
  onSaveFormation,
  onLoadFormation,
  onDeleteFormation,
  onRenameFormation,
  onReorderFormations
}) => {
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [draggedIndex, setDraggedIndex] = useState(null);

  const handleSave = () => {
    const formation = {
      id: generateId(),
      name: `队形 ${formations.length + 1}`,
      dancers: dancers.map(d => ({
        id: d.id,
        x: d.x,
        y: d.y,
        rotation: d.rotation,
        state: d.state
      })),
      createdAt: Date.now()
    };
    onSaveFormation(formation);
  };

  const handleNameEdit = (formation) => {
    setEditingId(formation.id);
    setEditName(formation.name);
  };

  const handleNameSave = () => {
    if (editingId && editName.trim()) {
      onRenameFormation(editingId, editName.trim());
    }
    setEditingId(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleNameSave();
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      const newFormations = [...formations];
      const [removed] = newFormations.splice(draggedIndex, 1);
      newFormations.splice(index, 0, removed);
      onReorderFormations(newFormations);
      setDraggedIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const renderFormationThumbnail = (formation) => {
    const minX = Math.min(...formation.dancers.map(d => d.x));
    const maxX = Math.max(...formation.dancers.map(d => d.x));
    const minY = Math.min(...formation.dancers.map(d => d.y));
    const maxY = Math.max(...formation.dancers.map(d => d.y));
    
    const padding = 20;
    const rangeX = maxX - minX || 100;
    const rangeY = maxY - minY || 100;
    const scale = Math.min(80 / rangeX, 50 / rangeY);

    return (
      <svg width="100" height="60" className="bg-gray-900 rounded">
        {formation.dancers.map((d, i) => {
          const originalDancer = dancers.find(od => od.id === d.id);
          const color = originalDancer?.color || '#888';
          const x = 10 + (d.x - minX) * scale;
          const y = 5 + (d.y - minY) * scale;
          
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="4"
              fill={color}
            />
          );
        })}
      </svg>
    );
  };

  return (
    <div className="formation-bar bg-gray-900 border-t border-gray-700 p-4">
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          保存队形
        </button>

        <div className="flex-1 flex items-center gap-3 overflow-x-auto pb-2">
          {formations.length === 0 ? (
            <span className="text-gray-500 text-sm">暂无保存的队形，点击上方按钮保存当前布局</span>
          ) : (
            formations.map((formation, index) => (
              <div
                key={formation.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`formation-item flex-shrink-0 p-3 rounded-lg cursor-pointer transition-all ${
                  formation.id === currentFormationId
                    ? 'bg-purple-600/30 border-2 border-purple-500'
                    : 'bg-gray-800 hover:bg-gray-700 border-2 border-transparent'
                } ${draggedIndex === index ? 'opacity-50' : ''}`}
                onClick={() => onLoadFormation(formation)}
              >
                <div className="mb-2">
                  {renderFormationThumbnail(formation)}
                </div>
                
                {editingId === formation.id ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={handleNameSave}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-gray-700 text-white text-xs px-2 py-1 rounded outline-none focus:ring-2 focus:ring-purple-500"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-white truncate">{formation.name}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNameEdit(formation);
                        }}
                        className="p-1 hover:bg-gray-600 rounded transition-colors"
                        title="重命名"
                      >
                        <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFormation(formation.id);
                        }}
                        className="p-1 hover:bg-red-600 rounded transition-colors"
                        title="删除"
                      >
                        <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FormationBar;
