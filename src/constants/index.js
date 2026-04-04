export const DANCER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F8B739', '#E84A5F', '#2A363B', '#FECEA8', '#FF847C'
];

export const STAGE_THEMES = {
  dark: {
    name: '深色模式',
    background: '#1a1a2e',
    floor: '#16213e',
    grid: 'rgba(255, 255, 255, 0.1)',
    text: '#ffffff'
  },
  theater: {
    name: '剧场模式',
    background: '#2d1b4e',
    floor: '#1a0a2e',
    grid: 'rgba(255, 215, 0, 0.2)',
    text: '#ffd700'
  },
  rehearsal: {
    name: '排练室模式',
    background: '#f5f5f5',
    floor: '#e0e0e0',
    grid: 'rgba(0, 0, 0, 0.2)',
    text: '#333333'
  }
};

export const DANCER_STATES = {
  standing: { name: '站立', scale: 1, opacity: 1 },
  crouching: { name: '蹲下', scale: 0.7, opacity: 0.8 },
  selected: { name: '选中', scale: 1.2, opacity: 1 }
};

export const STAGE_RATIO = 16 / 9;
export const MIN_DANCER_DISTANCE = 40;
export const ANIMATION_DURATION = 800;
