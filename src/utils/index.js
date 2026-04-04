import { v4 as uuidv4 } from 'uuid';
import { DANCER_COLORS, MIN_DANCER_DISTANCE } from '../constants';

export const generateId = () => uuidv4();

export const createDancer = (number, x, y) => ({
  id: generateId(),
  name: `舞者 ${number}`,
  number: number,
  x: x || 0,
  y: y || 0,
  rotation: 0,
  state: 'standing',
  color: DANCER_COLORS[(number - 1) % DANCER_COLORS.length]
});

export const getNextDancerNumber = (dancers) => {
  if (dancers.length === 0) return 1;
  const maxNumber = Math.max(...dancers.map(d => d.number));
  return maxNumber + 1;
};

export const checkCollision = (dancer1, dancer2) => {
  const dx = dancer1.x - dancer2.x;
  const dy = dancer1.y - dancer2.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < MIN_DANCER_DISTANCE;
};

export const getCollidingDancers = (dancers) => {
  const colliding = new Set();
  for (let i = 0; i < dancers.length; i++) {
    for (let j = i + 1; j < dancers.length; j++) {
      if (checkCollision(dancers[i], dancers[j])) {
        colliding.add(dancers[i].id);
        colliding.add(dancers[j].id);
      }
    }
  }
  return colliding;
};

export const mirrorFormation = (dancers, stageWidth) => {
  const centerX = stageWidth / 2;
  return dancers.map(dancer => {
    let newX = centerX * 2 - dancer.x;
    newX = Math.max(20, Math.min(stageWidth - 20, newX));
    return {
      ...dancer,
      x: newX,
      rotation: dancer.rotation === 0 ? 180 : (dancer.rotation === 180 ? 0 : dancer.rotation)
    };
  });
};

export const resetToLine = (dancers, stageWidth, stageHeight) => {
  const spacing = stageWidth / (dancers.length + 1);
  const centerY = stageHeight * 0.6;
  return dancers.map((dancer, index) => ({
    ...dancer,
    x: spacing * (index + 1),
    y: centerY,
    rotation: 0,
    state: 'standing'
  }));
};

export const easeInOutCubic = (t) => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export const interpolatePosition = (start, end, progress) => {
  const eased = easeInOutCubic(progress);
  return {
    x: start.x + (end.x - start.x) * eased,
    y: start.y + (end.y - start.y) * eased
  };
};
