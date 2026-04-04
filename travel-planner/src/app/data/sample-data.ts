import { TripPlan, Currency, ExchangeRate } from '../models/trip-item.model';

export const EXCHANGE_RATES: Record<Currency, ExchangeRate> = {
  CNY: { currency: 'CNY', rate: 1, symbol: '¥' },
  JPY: { currency: 'JPY', rate: 20.5, symbol: '¥' },
  USD: { currency: 'USD', rate: 0.14, symbol: '$' }
};

export const CATEGORY_COLORS: Record<string, string> = {
  accommodation: '#6366f1',
  food: '#f59e0b',
  transport: '#10b981',
  ticket: '#ef4444',
  shopping: '#8b5cf6',
  other: '#6b7280'
};

export const CATEGORY_ICONS: Record<string, string> = {
  accommodation: '🏨',
  food: '🍜',
  transport: '🚃',
  ticket: '🎫',
  shopping: '🛍️',
  other: '📌'
};

export const CATEGORY_NAMES: Record<string, string> = {
  accommodation: '住宿',
  food: '餐饮',
  transport: '交通',
  ticket: '门票',
  shopping: '购物',
  other: '其他'
};

export const generateSampleTripPlan = (): TripPlan => {
  const today = new Date();
  const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  
  const formatDate = (date: Date): string => {
    return date.toISOString().split('T')[0];
  };

  const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  return {
    id: 'sample-trip-001',
    title: '日本关西巡礼',
    description: '京都、大阪、奈良经典7日游',
    startDate: formatDate(startDate),
    totalDays: 7,
    baseCurrency: 'CNY',
    selectedCurrency: 'CNY',
    inspirationPool: [
      {
        id: 'insp-001',
        name: '京都御所',
        notes: '日本天皇的旧居，免费参观',
        durationMinutes: 90,
        estimatedCost: 0,
        expenseCategory: 'ticket',
        icon: '🏯',
        color: CATEGORY_COLORS.ticket
      },
      {
        id: 'insp-002',
        name: '一兰拉面',
        notes: '大阪著名的豚骨拉面，单人隔间',
        durationMinutes: 60,
        estimatedCost: 120,
        expenseCategory: 'food',
        icon: '🍜',
        color: CATEGORY_COLORS.food
      },
      {
        id: 'insp-003',
        name: '道顿堀',
        notes: '大阪最繁华的商业街，格力高广告牌',
        durationMinutes: 120,
        estimatedCost: 0,
        expenseCategory: 'shopping',
        icon: '🌃',
        color: CATEGORY_COLORS.shopping
      },
      {
        id: 'insp-004',
        name: '奈良公园',
        notes: '与小鹿互动，记得买鹿仙贝',
        durationMinutes: 180,
        estimatedCost: 30,
        expenseCategory: 'ticket',
        icon: '🦌',
        color: CATEGORY_COLORS.ticket
      },
      {
        id: 'insp-005',
        name: '蟹道乐',
        notes: '大阪著名的螃蟹料理，需提前预约',
        durationMinutes: 120,
        estimatedCost: 800,
        expenseCategory: 'food',
        icon: '🦀',
        color: CATEGORY_COLORS.food
      },
      {
        id: 'insp-006',
        name: '京都国际漫画博物馆',
        notes: '漫画爱好者必去',
        durationMinutes: 150,
        estimatedCost: 60,
        expenseCategory: 'ticket',
        icon: '📚',
        color: CATEGORY_COLORS.ticket
      }
    ],
    days: [
      {
        dayIndex: 0,
        date: formatDate(startDate),
        title: 'Day 1 - 抵达关西',
        items: [
          {
            id: 'item-001',
            name: '关西机场 → 京都',
            notes: '乘坐Haruka特快，约1小时15分钟',
            durationMinutes: 90,
            estimatedCost: 180,
            expenseCategory: 'transport',
            icon: '✈️',
            color: CATEGORY_COLORS.transport,
            dayIndex: 0,
            startTimeMinutes: 600,
            order: 0
          },
          {
            id: 'item-002',
            name: '入住酒店',
            notes: '建议选择四条河原町附近',
            durationMinutes: 60,
            estimatedCost: 600,
            expenseCategory: 'accommodation',
            icon: '🏨',
            color: CATEGORY_COLORS.accommodation,
            dayIndex: 0,
            startTimeMinutes: 750,
            order: 1
          },
          {
            id: 'item-003',
            name: '锦市场',
            notes: '京都的厨房，品尝各种小吃',
            durationMinutes: 120,
            estimatedCost: 150,
            expenseCategory: 'food',
            icon: '🍱',
            color: CATEGORY_COLORS.food,
            dayIndex: 0,
            startTimeMinutes: 870,
            order: 2
          },
          {
            id: 'item-004',
            name: '四条河原町夜景',
            notes: '京都最繁华的商业区',
            durationMinutes: 90,
            estimatedCost: 0,
            expenseCategory: 'other',
            icon: '🌙',
            color: CATEGORY_COLORS.other,
            dayIndex: 0,
            startTimeMinutes: 1020,
            order: 3
          }
        ]
      },
      {
        dayIndex: 1,
        date: formatDate(addDays(startDate, 1)),
        title: 'Day 2 - 京都古韵',
        items: [
          {
            id: 'item-005',
            name: '伏见稻荷大社',
            notes: '千本鸟居，建议早上去避开人潮',
            durationMinutes: 180,
            estimatedCost: 0,
            expenseCategory: 'ticket',
            icon: '⛩️',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 1,
            startTimeMinutes: 480,
            order: 0
          },
          {
            id: 'item-006',
            name: '清水寺',
            notes: '世界文化遗产，悬空舞台',
            durationMinutes: 120,
            estimatedCost: 40,
            expenseCategory: 'ticket',
            icon: '🏛️',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 1,
            startTimeMinutes: 720,
            order: 1
          },
          {
            id: 'item-007',
            name: '祇园',
            notes: '传统艺伎区，可能偶遇艺伎',
            durationMinutes: 90,
            estimatedCost: 0,
            expenseCategory: 'other',
            icon: '👘',
            color: CATEGORY_COLORS.other,
            dayIndex: 1,
            startTimeMinutes: 870,
            order: 2
          },
          {
            id: 'item-008',
            name: '怀石料理',
            notes: '体验传统日本料理',
            durationMinutes: 120,
            estimatedCost: 500,
            expenseCategory: 'food',
            icon: '🍣',
            color: CATEGORY_COLORS.food,
            dayIndex: 1,
            startTimeMinutes: 990,
            order: 3
          }
        ]
      },
      {
        dayIndex: 2,
        date: formatDate(addDays(startDate, 2)),
        title: 'Day 3 - 京都深度',
        items: [
          {
            id: 'item-009',
            name: '金阁寺',
            notes: '金碧辉煌的禅寺，镜湖池倒影',
            durationMinutes: 90,
            estimatedCost: 30,
            expenseCategory: 'ticket',
            icon: '✨',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 2,
            startTimeMinutes: 540,
            order: 0
          },
          {
            id: 'item-010',
            name: '龙安寺',
            notes: '著名的枯山水庭院',
            durationMinutes: 60,
            estimatedCost: 30,
            expenseCategory: 'ticket',
            icon: '🪨',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 2,
            startTimeMinutes: 660,
            order: 1
          },
          {
            id: 'item-011',
            name: '哲学之道',
            notes: '樱花季节最美的散步道',
            durationMinutes: 90,
            estimatedCost: 0,
            expenseCategory: 'other',
            icon: '🌸',
            color: CATEGORY_COLORS.other,
            dayIndex: 2,
            startTimeMinutes: 750,
            order: 2
          },
          {
            id: 'item-012',
            name: '先斗町',
            notes: '传统居酒屋街，晚餐推荐',
            durationMinutes: 120,
            estimatedCost: 200,
            expenseCategory: 'food',
            icon: '🍶',
            color: CATEGORY_COLORS.food,
            dayIndex: 2,
            startTimeMinutes: 960,
            order: 3
          }
        ]
      },
      {
        dayIndex: 3,
        date: formatDate(addDays(startDate, 3)),
        title: 'Day 4 - 奈良一日',
        items: [
          {
            id: 'item-013',
            name: '京都 → 奈良',
            notes: 'JR奈良线，约45分钟',
            durationMinutes: 60,
            estimatedCost: 50,
            expenseCategory: 'transport',
            icon: '🚃',
            color: CATEGORY_COLORS.transport,
            dayIndex: 3,
            startTimeMinutes: 540,
            order: 0
          },
          {
            id: 'item-014',
            name: '东大寺',
            notes: '世界最大的青铜佛像',
            durationMinutes: 120,
            estimatedCost: 40,
            expenseCategory: 'ticket',
            icon: '🗿',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 3,
            startTimeMinutes: 630,
            order: 1
          },
          {
            id: 'item-015',
            name: '春日大社',
            notes: '数千盏石灯笼和铜灯笼',
            durationMinutes: 90,
            estimatedCost: 30,
            expenseCategory: 'ticket',
            icon: '🏮',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 3,
            startTimeMinutes: 780,
            order: 2
          },
          {
            id: 'item-016',
            name: '奈良公园',
            notes: '与小鹿亲密互动',
            durationMinutes: 120,
            estimatedCost: 20,
            expenseCategory: 'ticket',
            icon: '🦌',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 3,
            startTimeMinutes: 900,
            order: 3
          },
          {
            id: 'item-017',
            name: '奈良 → 大阪',
            notes: 'JR大和线，约45分钟',
            durationMinutes: 60,
            estimatedCost: 50,
            expenseCategory: 'transport',
            icon: '🚃',
            color: CATEGORY_COLORS.transport,
            dayIndex: 3,
            startTimeMinutes: 1050,
            order: 4
          }
        ]
      },
      {
        dayIndex: 4,
        date: formatDate(addDays(startDate, 4)),
        title: 'Day 5 - 大阪探索',
        items: [
          {
            id: 'item-018',
            name: '大阪城',
            notes: '丰臣秀吉建造的名城',
            durationMinutes: 150,
            estimatedCost: 40,
            expenseCategory: 'ticket',
            icon: '🏰',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 4,
            startTimeMinutes: 540,
            order: 0
          },
          {
            id: 'item-019',
            name: '大阪城公园',
            notes: '赏樱胜地，休闲散步',
            durationMinutes: 60,
            estimatedCost: 0,
            expenseCategory: 'other',
            icon: '🌳',
            color: CATEGORY_COLORS.other,
            dayIndex: 4,
            startTimeMinutes: 720,
            order: 1
          },
          {
            id: 'item-020',
            name: '道顿堀',
            notes: '大阪美食街，格力高广告牌打卡',
            durationMinutes: 120,
            estimatedCost: 200,
            expenseCategory: 'food',
            icon: '🎡',
            color: CATEGORY_COLORS.food,
            dayIndex: 4,
            startTimeMinutes: 840,
            order: 2
          },
          {
            id: 'item-021',
            name: '心斋桥',
            notes: '购物天堂，从药妆到奢侈品',
            durationMinutes: 180,
            estimatedCost: 500,
            expenseCategory: 'shopping',
            icon: '🛍️',
            color: CATEGORY_COLORS.shopping,
            dayIndex: 4,
            startTimeMinutes: 990,
            order: 3
          }
        ]
      },
      {
        dayIndex: 5,
        date: formatDate(addDays(startDate, 5)),
        title: 'Day 6 - 环球影城',
        items: [
          {
            id: 'item-022',
            name: '日本环球影城',
            notes: '哈利波特魔法世界必去！建议购买快速通票',
            durationMinutes: 600,
            estimatedCost: 800,
            expenseCategory: 'ticket',
            icon: '🎢',
            color: CATEGORY_COLORS.ticket,
            dayIndex: 5,
            startTimeMinutes: 480,
            order: 0
          },
          {
            id: 'item-023',
            name: '哈利波特园区',
            notes: '黄油啤酒、禁忌之旅',
            durationMinutes: 180,
            estimatedCost: 150,
            expenseCategory: 'food',
            icon: '⚡',
            color: CATEGORY_COLORS.food,
            dayIndex: 5,
            startTimeMinutes: 600,
            order: 1
          },
          {
            id: 'item-024',
            name: '晚餐',
            notes: '梅田地区美食',
            durationMinutes: 90,
            estimatedCost: 200,
            expenseCategory: 'food',
            icon: '🍽️',
            color: CATEGORY_COLORS.food,
            dayIndex: 5,
            startTimeMinutes: 1080,
            order: 2
          }
        ]
      },
      {
        dayIndex: 6,
        date: formatDate(addDays(startDate, 6)),
        title: 'Day 7 - 返程',
        items: [
          {
            id: 'item-025',
            name: '最后购物',
            notes: '机场免税店或市区最后采购',
            durationMinutes: 120,
            estimatedCost: 300,
            expenseCategory: 'shopping',
            icon: '🛍️',
            color: CATEGORY_COLORS.shopping,
            dayIndex: 6,
            startTimeMinutes: 540,
            order: 0
          },
          {
            id: 'item-026',
            name: '大阪 → 关西机场',
            notes: 'Haruka特快或机场大巴',
            durationMinutes: 60,
            estimatedCost: 120,
            expenseCategory: 'transport',
            icon: '✈️',
            color: CATEGORY_COLORS.transport,
            dayIndex: 6,
            startTimeMinutes: 720,
            order: 1
          }
        ]
      }
    ]
  };
};
