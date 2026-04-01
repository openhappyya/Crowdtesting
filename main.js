const { app, BrowserWindow, ipcMain, Notification, Tray, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;

const userDataPath = app.getPath('userData');
const dataFilePath = path.join(userDataPath, 'study-data.json');

function ensureDataFile() {
  if (!fs.existsSync(dataFilePath)) {
    const defaultData = {
      subjects: [],
      tasks: [],
      plans: [],
      planGroups: [],
      completedRecords: [],
      settings: {
        examDate: null,
        dailyReminderTime: '20:00',
        weeklyReminderEnabled: true
      }
    };
    fs.writeFileSync(dataFilePath, JSON.stringify(defaultData, null, 2));
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    title: '期末复习进度管理',
    backgroundColor: '#f8fafc',
    icon: path.join(__dirname, 'assets/icon.png')
  });

  mainWindow.loadFile('index.html');
}

ipcMain.handle('save-data', async (event, data) => {
  fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));
  return { success: true };
});

ipcMain.handle('load-data', async () => {
  ensureDataFile();
  const data = fs.readFileSync(dataFilePath, 'utf8');
  return JSON.parse(data);
});

ipcMain.handle('show-notification', async (event, title, body) => {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title,
      body: body,
      icon: path.join(__dirname, 'assets/icon.png')
    });
    notification.show();
  }
  return { success: true };
});

function createTray() {
  try {
    const iconPath = path.join(__dirname, 'assets/icon.png');
    if (require('fs').existsSync(iconPath)) {
      tray = new Tray(iconPath);
    } else {
      tray = new Tray(path.join(__dirname, 'node_modules/electron/dist/resources/electron.ico'));
    }
    const contextMenu = Menu.buildFromTemplate([
      { label: '显示窗口', click: () => mainWindow.show() },
      { label: '退出', click: () => app.quit() }
    ]);
    tray.setToolTip('期末复习进度管理');
    tray.setContextMenu(contextMenu);
  } catch (e) {
    console.log('Tray not available:', e.message);
  }
}

app.whenReady().then(() => {
  ensureDataFile();
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
