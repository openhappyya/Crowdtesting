const { app, BrowserWindow, ipcMain, Notification, Tray, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;

const userDataPath = path.join(app.getPath('userData'), 'data.json');

function initializeDataFile() {
  if (!fs.existsSync(userDataPath)) {
    const initialData = {
      subjects: [],
      plans: [],
      tasks: [],
      examDate: null,
      settings: {
        dailyReminderTime: '09:00',
        weeklyReminderEnabled: true
      }
    };
    fs.writeFileSync(userDataPath, JSON.stringify(initialData, null, 2));
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, 'assets/icon.png');
  const windowOptions = {
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  };
  
  if (fs.existsSync(iconPath)) {
    windowOptions.icon = iconPath;
  }
  
  mainWindow = new BrowserWindow(windowOptions);

  mainWindow.loadFile('index.html');

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('minimize', (e) => {
    e.preventDefault();
    mainWindow.hide();
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets/icon.png');
  if (fs.existsSync(iconPath)) {
    tray = new Tray(iconPath);
    const contextMenu = Menu.buildFromTemplate([
      { label: '显示窗口', click: () => mainWindow.show() },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() }
    ]);
    tray.setToolTip('期末复习进度管理');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
      mainWindow.show();
    });
  }
}

app.whenReady().then(() => {
  initializeDataFile();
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

ipcMain.handle('read-data', async () => {
  try {
    const data = fs.readFileSync(userDataPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('读取数据失败:', error);
    return null;
  }
});

ipcMain.handle('write-data', async (event, data) => {
  try {
    fs.writeFileSync(userDataPath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('保存数据失败:', error);
    return false;
  }
});

ipcMain.handle('show-notification', async (event, title, body) => {
  if (Notification.isSupported()) {
    const notificationOptions = {
      title: title,
      body: body
    };
    const iconPath = path.join(__dirname, 'assets/icon.png');
    if (fs.existsSync(iconPath)) {
      notificationOptions.icon = iconPath;
    }
    const notification = new Notification(notificationOptions);
    notification.show();
    return true;
  }
  return false;
});

ipcMain.handle('show-window', async () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
});
