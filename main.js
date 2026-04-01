const { app, BrowserWindow, ipcMain, Notification, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (process.platform === 'win32') {
  app.setAppUserModelId('com.study.plan.manager');
}

const userDataPath = app.getPath('userData');
const dataFilePath = path.join(userDataPath, 'study-data.json');

let mainWindow;
const notifiedTasks = new Set();
let lastDailyReminder = null;
let lastWeeklyReminder = null;

function ensureDataFile() {
  if (!fs.existsSync(dataFilePath)) {
    const defaultData = {
      subjects: [],
      tasks: [],
      plans: [],
      completedTasks: [],
      examDate: null,
      settings: {
        dailyReminderTime: '20:00',
        weeklyReminderDay: 0
      }
    };
    fs.writeFileSync(dataFilePath, JSON.stringify(defaultData, null, 2));
  }
}

function loadData() {
  try {
    const data = fs.readFileSync(dataFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return {
      subjects: [],
      tasks: [],
      plans: [],
      completedTasks: [],
      examDate: null,
      settings: {
        dailyReminderTime: '20:00',
        weeklyReminderDay: 0
      }
    };
  }
}

function saveData(data) {
  fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    title: '期末复习计划管理器',
    backgroundColor: '#f8fafc',
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  mainWindow.loadFile('index.html');

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showNotification(title, body) {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title,
      body: body,
      icon: path.join(__dirname, 'assets', 'icon.png'),
      silent: false
    });
    notification.show();
    notification.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
    });
  }
}

let reminderInterval;

function startReminderCheck() {
  reminderInterval = setInterval(() => {
    const now = new Date();
    const today = now.toDateString();
    const data = loadData();
    const [reminderHour, reminderMinute] = data.settings.dailyReminderTime.split(':').map(Number);

    if (now.getHours() === reminderHour && now.getMinutes() === reminderMinute && lastDailyReminder !== today) {
      showNotification('📚 每日复习记录提醒', '记得记录今天完成的复习任务和刷题情况哦！');
      lastDailyReminder = today;
    }

    const weekKey = now.getFullYear() + '-' + now.getWeek();
    if (now.getDay() === data.settings.weeklyReminderDay && now.getHours() === 20 && now.getMinutes() === 0 && lastWeeklyReminder !== weekKey) {
      showNotification('📅 新周计划提醒', '新的一周即将开始，记得创建新的复习计划！');
      lastWeeklyReminder = weekKey;
    }

    for (const task of data.tasks) {
      if (task.reminderTime && !task.completed && !notifiedTasks.has(task.id)) {
        const taskTime = new Date(task.reminderTime);
        if (now >= taskTime && now - taskTime < 60000) {
          showNotification('⏰ 任务提醒', `记得完成：${task.title}`);
          notifiedTasks.add(task.id);
        }
      }
    }
  }, 30000);
}

Date.prototype.getWeek = function() {
  const d = new Date(Date.UTC(this.getFullYear(), this.getMonth(), this.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
};

app.whenReady().then(() => {
  ensureDataFile();
  createWindow();
  startReminderCheck();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    clearInterval(reminderInterval);
    app.quit();
  }
});

ipcMain.handle('load-data', () => {
  return loadData();
});

ipcMain.handle('save-data', (event, data) => {
  saveData(data);
  return true;
});

ipcMain.handle('show-notification', (event, title, body) => {
  showNotification(title, body);
  return true;
});
