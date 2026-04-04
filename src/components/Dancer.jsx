import React, { useState, useRef, useEffect, useCallback } from 'react';
import { DANCER_STATES } from '../constants';
import './Dancer.scss';

const Dancer = ({
  dancer,
  isSelected,
  stageWidth,
  stageHeight,
  stageSize,
  onDrag,
  onRotate,
  onSelect
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [wasInteracting, setWasInteracting] = useState(false);
  const dancerRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, dancerX: 0, dancerY: 0 });
  const rotateStartRef = useRef({ angle: 0, dancerRotation: 0 });

  const stateConfig = DANCER_STATES[dancer.state];
  
  const baseSize = 800;
  const scaleFactor = stageSize ? stageSize.width / baseSize : 1;
  const dancerSize = 40 * Math.max(0.5, Math.min(1.5, scaleFactor));
  
  const scale = isSelected ? 1.3 : stateConfig.scale;

  const handleMouseDown = useCallback((e) => {
    e.stopPropagation();
    e.preventDefault();
    setWasInteracting(true);
    onSelect();
    
    if (e.target.classList.contains('rotation-handle')) {
      setIsRotating(true);
      const rect = dancerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
      rotateStartRef.current = { angle, dancerRotation: dancer.rotation };
    } else {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        dancerX: dancer.x,
        dancerY: dancer.y
      };
    }
  }, [dancer, onSelect]);

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const newX = dragStartRef.current.dancerX + dx;
      const newY = dragStartRef.current.dancerY + dy;
      onDrag(dancer.id, newX, newY);
    }
    
    if (isRotating) {
      const rect = dancerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const currentAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
      const deltaAngle = currentAngle - rotateStartRef.current.angle;
      const newRotation = (rotateStartRef.current.dancerRotation + deltaAngle + 360) % 360;
      onRotate(dancer.id, newRotation);
    }
  }, [isDragging, isRotating, dancer.id, onDrag, onRotate]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsRotating(false);
    setTimeout(() => setWasInteracting(false), 0);
  }, []);

  const handleClick = useCallback((e) => {
    e.stopPropagation();
    if (wasInteracting) {
      e.preventDefault();
    }
  }, [wasInteracting]);

  useEffect(() => {
    if (isDragging || isRotating) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isRotating, handleMouseMove, handleMouseUp]);

  const getStateColor = () => {
    if (dancer.state === 'crouching') return 'rgba(0, 0, 0, 0.3)';
    return 'transparent';
  };

  return (
    <div
      ref={dancerRef}
      className={`dancer absolute cursor-grab select-none ${isDragging ? 'cursor-grabbing' : ''} ${isSelected ? 'dancer-selected' : ''}`}
      style={{
        left: dancer.x - dancerSize / 2,
        top: dancer.y - dancerSize / 2,
        width: dancerSize,
        height: dancerSize,
        transform: `scale(${scale})`,
        opacity: stateConfig.opacity,
        transition: isDragging || isRotating ? 'none' : 'transform 0.3s ease, opacity 0.3s ease',
        zIndex: isSelected ? 100 : 10
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div
        className="dancer-body w-full h-full rounded-full flex flex-col items-center justify-center text-white font-bold shadow-lg"
        style={{
          backgroundColor: dancer.color,
          fontSize: `${dancerSize * 0.25}px`,
          boxShadow: isSelected 
            ? `0 0 ${dancerSize * 0.5}px ${dancer.color}, 0 0 ${dancerSize}px ${dancer.color}40`
            : `0 ${dancerSize * 0.1}px ${dancerSize * 0.2}px rgba(0, 0, 0, 0.3)`,
          border: isSelected ? `${dancerSize * 0.075}px solid white` : 'none'
        }}
      >
        <span style={{ position: 'relative', zIndex: 1, lineHeight: 1 }}>
          {dancer.number}
        </span>
        <span 
          style={{ 
            position: 'relative', 
            zIndex: 1, 
            fontSize: `${dancerSize * 0.12}px`,
            lineHeight: 1,
            marginTop: '2px',
            whiteSpace: 'nowrap',
            maxWidth: `${dancerSize * 1.5}px`,
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {dancer.name}
        </span>
      </div>

      <div
        className="direction-indicator absolute"
        style={{
          width: dancerSize,
          height: dancerSize,
          left: 0,
          top: 0,
          transform: `rotate(${dancer.rotation}deg)`,
          pointerEvents: 'none'
        }}
      >
        <div
          className="absolute"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${dancerSize * 0.15}px solid transparent`,
            borderRight: `${dancerSize * 0.15}px solid transparent`,
            borderBottom: `${dancerSize * 0.3}px solid ${isSelected ? 'white' : dancer.color}`,
            left: '50%',
            top: `${-dancerSize * 0.2}px`,
            transform: 'translateX(-50%)',
            filter: isSelected ? `drop-shadow(0 0 ${dancerSize * 0.1}px white)` : 'none'
          }}
        />
      </div>

      {isSelected && (
        <div
          className="rotation-handle absolute cursor-crosshair"
          style={{
            width: dancerSize * 0.4,
            height: dancerSize * 0.4,
            backgroundColor: 'white',
            borderRadius: '50%',
            left: '50%',
            top: `${-dancerSize * 0.6}px`,
            transform: `translateX(-50%) rotate(${dancer.rotation}deg)`,
            transformOrigin: `50% ${dancerSize * 1.1}px`,
            boxShadow: `0 0 ${dancerSize * 0.2}px rgba(0, 0, 0, 0.5)`,
            border: `${dancerSize * 0.05}px solid #333`
          }}
        />
      )}

      {dancer.state === 'crouching' && (
        <div
          className="absolute inset-0 rounded-full"
          style={{
            backgroundColor: getStateColor(),
            pointerEvents: 'none'
          }}
        />
      )}
    </div>
  );
};

export default Dancer;
