import React, { useState, useCallback, useEffect, useRef } from 'react';
import StageCanvas from './components/StageCanvas';
import Sidebar from './components/Sidebar';
import FormationBar from './components/FormationBar';
import { createDancer, resetToLine, mirrorFormation, getCollidingDancers, interpolatePosition, getNextDancerNumber } from './utils';
import { ANIMATION_DURATION } from './constants';
import './App.scss';

function App() {
  const [dancers, setDancers] = useState([]);
  const [selectedDancerId, setSelectedDancerId] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [showGrid, setShowGrid] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [formations, setFormations] = useState([]);
  const [currentFormationId, setCurrentFormationId] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [collidingDancers, setCollidingDancers] = useState(new Set());
  
  const animationRef = useRef(null);
  const stageSizeRef = useRef({ width: 800, height: 450 });

  useEffect(() => {
    const initialDancers = [];
    const count = 5;
    const spacing = 800 / (count + 1);
    const centerY = 450 * 0.6;
    
    for (let i = 0; i < count; i++) {
      initialDancers.push(createDancer(i + 1, spacing * (i + 1), centerY));
    }
    
    setDancers(initialDancers);
  }, []);

  useEffect(() => {
    const colliding = getCollidingDancers(dancers);
    setCollidingDancers(colliding);
  }, [dancers]);

  const handleAddDancer = useCallback(() => {
    const nextNumber = getNextDancerNumber(dancers);
    const newDancer = createDancer(
      nextNumber,
      stageSizeRef.current.width / 2,
      stageSizeRef.current.height * 0.6
    );
    setDancers(prev => [...prev, newDancer]);
    setSelectedDancerId(newDancer.id);
  }, [dancers]);

  const handleRemoveDancer = useCallback((id) => {
    setDancers(prev => prev.filter(d => d.id !== id));
    if (selectedDancerId === id) {
      setSelectedDancerId(null);
    }
  }, [selectedDancerId]);

  const handleDancerSelect = useCallback((id) => {
    setSelectedDancerId(id);
  }, []);

  const handleDancerUpdate = useCallback((id, updates) => {
    setDancers(prev => prev.map(d => 
      d.id === id ? { ...d, ...updates } : d
    ));
  }, []);

  const handleStageClick = useCallback((x, y) => {
    setSelectedDancerId(null);
  }, []);

  const handleThemeChange = useCallback((newTheme) => {
    setTheme(newTheme);
  }, []);

  const handleToggleGrid = useCallback(() => {
    setShowGrid(prev => !prev);
  }, []);

  const handleReset = useCallback(() => {
    setDancers(prev => resetToLine(prev, stageSizeRef.current.width, stageSizeRef.current.height));
    setSelectedDancerId(null);
    setCurrentFormationId(null);
  }, []);

  const handleMirror = useCallback(() => {
    setDancers(prev => mirrorFormation(prev, stageSizeRef.current.width));
  }, []);

  const handleSaveFormation = useCallback((formation) => {
    setFormations(prev => [...prev, formation]);
    setCurrentFormationId(formation.id);
  }, []);

  const handleLoadFormation = useCallback((formation) => {
    if (isAnimating) return;
    
    setIsAnimating(true);
    setCurrentFormationId(formation.id);
    
    const startPositions = dancers.map(d => ({
      id: d.id,
      x: d.x,
      y: d.y,
      rotation: d.rotation,
      state: d.state
    }));
    
    const targetPositions = formation.dancers;
    
    const startTime = performance.now();
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
      
      setDancers(prev => prev.map(dancer => {
        const start = startPositions.find(s => s.id === dancer.id);
        const target = targetPositions.find(t => t.id === dancer.id);
        
        if (!start || !target) return dancer;
        
        const pos = interpolatePosition(start, target, progress);
        const rotation = start.rotation + (target.rotation - start.rotation) * progress;
        
        return {
          ...dancer,
          x: pos.x,
          y: pos.y,
          rotation: rotation,
          state: progress >= 0.9 ? target.state : dancer.state
        };
      }));
      
      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setDancers(prev => prev.map(dancer => {
          const target = targetPositions.find(t => t.id === dancer.id);
          if (!target) return dancer;
          return {
            ...dancer,
            x: target.x,
            y: target.y,
            rotation: target.rotation,
            state: target.state
          };
        }));
        setIsAnimating(false);
      }
    };
    
    animationRef.current = requestAnimationFrame(animate);
  }, [dancers, isAnimating]);

  const handleDeleteFormation = useCallback((id) => {
    setFormations(prev => prev.filter(f => f.id !== id));
    if (currentFormationId === id) {
      setCurrentFormationId(null);
    }
  }, [currentFormationId]);

  const handleRenameFormation = useCallback((id, name) => {
    setFormations(prev => prev.map(f => 
      f.id === id ? { ...f, name } : f
    ));
  }, []);

  const handleReorderFormations = useCallback((newFormations) => {
    setFormations(newFormations);
  }, []);

  const handleStageSizeChange = useCallback((size) => {
    stageSizeRef.current = size;
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed(prev => !prev);
  }, []);

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return (
    <div className="app-container flex flex-col h-screen bg-gray-900">
      <header className="app-header bg-gray-800 border-b border-gray-700 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">K-Choreo</h1>
            <p className="text-xs text-gray-400">编舞模拟器</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {collidingDancers.size > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600/20 border border-red-500/50 rounded-lg">
              <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-sm text-red-400">碰撞预警: {collidingDancers.size} 位舞者</span>
            </div>
          )}
          
          <div className="text-sm text-gray-400">
            舞者: {dancers.length} | 队形: {formations.length}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          dancers={dancers}
          selectedDancerId={selectedDancerId}
          theme={theme}
          showGrid={showGrid}
          onAddDancer={handleAddDancer}
          onRemoveDancer={handleRemoveDancer}
          onDancerSelect={handleDancerSelect}
          onDancerUpdate={handleDancerUpdate}
          onThemeChange={handleThemeChange}
          onToggleGrid={handleToggleGrid}
          onReset={handleReset}
          onMirror={handleMirror}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
        />

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-hidden p-4">
            <StageCanvas
              dancers={dancers}
              selectedDancerId={selectedDancerId}
              theme={theme}
              showGrid={showGrid}
              onDancerSelect={handleDancerSelect}
              onDancerUpdate={handleDancerUpdate}
              onStageClick={handleStageClick}
              spotlightTarget={selectedDancerId}
              onStageSizeChange={handleStageSizeChange}
            />
          </div>

          <FormationBar
            formations={formations}
            currentFormationId={currentFormationId}
            dancers={dancers}
            onSaveFormation={handleSaveFormation}
            onLoadFormation={handleLoadFormation}
            onDeleteFormation={handleDeleteFormation}
            onRenameFormation={handleRenameFormation}
            onReorderFormations={handleReorderFormations}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
