const { app, BrowserWindow, ipcMain, Notification, shell, Menu } = require('electron');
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

function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '新建任务',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.send('open-task-modal');
            }
          }
        },
        {
          label: '新建科目',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.send('open-subject-modal');
            }
          }
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '重做', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
        { label: '删除', accelerator: 'CmdOrCtrl+Backspace', role: 'delete' },
        { type: 'separator' },
        { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }
      ]
    },
    {
      label: '视图',
      submenu: [
        {
          label: '重新加载',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.reload();
            }
          }
        },
        {
          label: '强制重新加载',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.reloadIgnoringCache();
            }
          }
        },
        {
          label: '切换开发者工具',
          accelerator: 'F12',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.toggleDevTools();
            }
          }
        },
        { type: 'separator' },
        {
          label: '实际大小',
          accelerator: 'CmdOrCtrl+0',
          role: 'resetZoom'
        },
        {
          label: '放大',
          accelerator: 'CmdOrCtrl+Plus',
          role: 'zoomIn'
        },
        {
          label: '缩小',
          accelerator: 'CmdOrCtrl+-',
          role: 'zoomOut'
        },
        { type: 'separator' },
        {
          label: '全屏',
          accelerator: 'F11',
          role: 'togglefullscreen'
        }
      ]
    },
    {
      label: '窗口',
      submenu: [
        {
          label: '最小化',
          accelerator: 'CmdOrCtrl+M',
          role: 'minimize'
        },
        {
          label: '关闭',
          accelerator: 'CmdOrCtrl+W',
          role: 'close'
        }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            if (mainWindow) {
              const { dialog } = require('electron');
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: '关于',
                message: '期末复习计划管理器',
                detail: '版本 1.0.0\n\n一个帮助你管理复习进度的应用程序。'
              });
            }
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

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

  createMenu();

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
