const { app, BrowserWindow, ipcMain, Notification, Tray, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;

const userDataPath = app.getPath('userData');
const dataPath = path.join(userDataPath, 'study-data.json');

function loadData() {
    try {
        if (fs.existsSync(dataPath)) {
            const data = fs.readFileSync(dataPath, 'utf-8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error('Error loading data:', e);
    }
    return {
        subjects: [],
        tasks: {},
        plans: {},
        completedTasks: {},
        exercises: {},
        examDate: null,
        examName: '期末考试',
        settings: {
            reminderTime: '21:00',
            weeklyReminder: true
        }
    };
}

function saveData(data) {
    try {
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
        console.error('Error saving data:', e);
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 700,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        titleBarStyle: 'default',
        backgroundColor: '#f8fafc'
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('close', (event) => {
        if (process.platform === 'win32') {
            event.preventDefault();
            mainWindow.hide();
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

function createTray() {
    try {
        const iconPath = path.join(__dirname, 'assets', 'icon.png');
        if (fs.existsSync(iconPath)) {
            tray = new Tray(iconPath);
        } else {
            tray = new Tray(path.join(__dirname, 'assets', 'icon.ico'));
        }
    } catch (e) {
        console.error('Error creating tray:', e);
        return;
    }

    const contextMenu = Menu.buildFromTemplate([
        {
            label: '显示窗口',
            click: () => {
                if (mainWindow) {
                    mainWindow.show();
                    mainWindow.focus();
                }
            }
        },
        {
            label: '退出',
            click: () => {
                if (process.platform !== 'darwin') {
                    app.quit();
                }
            }
        }
    ]);

    tray.setToolTip('期末复习计划管理');
    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
        if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
        }
    });
}

app.whenReady().then(() => {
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

ipcMain.handle('load-data', () => {
    return loadData();
});

ipcMain.handle('save-data', (event, data) => {
    saveData(data);
    return true;
});

ipcMain.handle('show-notification', (event, title, body) => {
    if (Notification.isSupported()) {
        const notification = new Notification({
            title: title,
            body: body,
            icon: path.join(__dirname, 'assets', 'icon.png')
        });
        notification.show();
        notification.on('click', () => {
            if (mainWindow) {
                mainWindow.show();
                mainWindow.focus();
            }
        });
    }
    return true;
});

ipcMain.handle('show-window', () => {
    if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
    }
    return true;
});
