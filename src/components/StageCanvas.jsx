import React, { useRef, useEffect, useState, useCallback } from 'react';
import Dancer from './Dancer';
import { STAGE_THEMES, STAGE_RATIO } from '../constants';
import './StageCanvas.scss';

const StageCanvas = ({
  dancers,
  selectedDancerId,
  theme,
  showGrid,
  onDancerSelect,
  onDancerUpdate,
  onStageClick,
  spotlightTarget,
  onStageSizeChange
}) => {
  const containerRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 450 });
  const themeConfig = STAGE_THEMES[theme];

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const container = containerRef.current.parentElement;
        const containerWidth = container.clientWidth - 40;
        const containerHeight = container.clientHeight - 40;
        
        let width, height;
        if (containerWidth / containerHeight > STAGE_RATIO) {
          height = containerHeight;
          width = height * STAGE_RATIO;
        } else {
          width = containerWidth;
          height = width / STAGE_RATIO;
        }
        
        setStageSize({ width, height });
        if (onStageSizeChange) {
          onStageSizeChange({ width, height });
        }
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [onStageSizeChange]);

  const handleDancerDrag = useCallback((dancerId, newX, newY) => {
    const clampedX = Math.max(20, Math.min(stageSize.width - 20, newX));
    const clampedY = Math.max(20, Math.min(stageSize.height - 20, newY));
    onDancerUpdate(dancerId, { x: clampedX, y: clampedY });
  }, [stageSize, onDancerUpdate]);

  const handleDancerRotate = useCallback((dancerId, rotation) => {
    onDancerUpdate(dancerId, { rotation });
  }, [onDancerUpdate]);

  const handleStageClick = (e) => {
    if (e.target === e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      onStageClick(x, y);
    }
  };

  const getSpotlightPosition = () => {
    if (spotlightTarget) {
      const dancer = dancers.find(d => d.id === spotlightTarget);
      if (dancer) {
        return { x: dancer.x, y: dancer.y };
      }
    }
    return { x: stageSize.width / 2, y: stageSize.height * 0.6 };
  };

  const spotlightPos = getSpotlightPosition();

  return (
    <div 
      ref={containerRef}
      className="stage-container flex items-center justify-center p-5"
      style={{ 
        perspective: '1000px',
        width: '100%',
        height: '100%'
      }}
    >
      <div
        className="stage-canvas relative overflow-hidden rounded-lg shadow-2xl"
        style={{
          width: stageSize.width,
          height: stageSize.height,
          background: `linear-gradient(180deg, ${themeConfig.background} 0%, ${themeConfig.floor} 100%)`,
          transformStyle: 'preserve-3d',
          transform: 'rotateX(10deg)',
          border: `3px solid ${themeConfig.grid}`
        }}
        onClick={handleStageClick}
      >
        <div 
          className="stage-floor absolute inset-0"
          style={{
            background: `linear-gradient(180deg, 
              transparent 0%, 
              ${themeConfig.floor}40 30%, 
              ${themeConfig.floor}80 100%)`,
            transform: 'rotateX(-5deg)',
            transformOrigin: 'bottom center'
          }}
        />

        {showGrid && (
          <svg 
            className="absolute inset-0 pointer-events-none"
            width={stageSize.width}
            height={stageSize.height}
          >
            <line
              x1={stageSize.width / 2}
              y1="0"
              x2={stageSize.width / 2}
              y2={stageSize.height}
              stroke={themeConfig.grid}
              strokeWidth="2"
              strokeDasharray="10,5"
            />
            <line
              x1={stageSize.width / 4}
              y1="0"
              x2={stageSize.width / 4}
              y2={stageSize.height}
              stroke={themeConfig.grid}
              strokeWidth="1"
              strokeDasharray="5,5"
            />
            <line
              x1={stageSize.width * 3 / 4}
              y1="0"
              x2={stageSize.width * 3 / 4}
              y2={stageSize.height}
              stroke={themeConfig.grid}
              strokeWidth="1"
              strokeDasharray="5,5"
            />
            <line
              x1="0"
              y1={stageSize.height / 2}
              x2={stageSize.width}
              y2={stageSize.height / 2}
              stroke={themeConfig.grid}
              strokeWidth="1"
              strokeDasharray="5,5"
            />
          </svg>
        )}

        <div
          className="spotlight absolute pointer-events-none"
          style={{
            width: 200,
            height: 200,
            left: spotlightPos.x - 100,
            top: spotlightPos.y - 100,
            background: `radial-gradient(circle, 
              rgba(255, 255, 200, 0.3) 0%, 
              rgba(255, 255, 200, 0.1) 40%, 
              transparent 70%)`,
            borderRadius: '50%',
            filter: 'blur(20px)'
          }}
        />

        {dancers.map(dancer => (
          <Dancer
            key={dancer.id}
            dancer={dancer}
            isSelected={dancer.id === selectedDancerId}
            stageWidth={stageSize.width}
            stageHeight={stageSize.height}
            stageSize={stageSize}
            onDrag={handleDancerDrag}
            onRotate={handleDancerRotate}
            onSelect={() => onDancerSelect(dancer.id)}
          />
        ))}
      </div>
    </div>
  );
};

export default StageCanvas;
