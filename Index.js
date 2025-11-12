const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');

let mainWindow;
let addWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'assets', 'index.html'));

  const mainMenu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(mainMenu);

  mainWindow.webContents.openDevTools();
}

function createAddWindow() {
  addWindow = new BrowserWindow({
    width: 400,
    height: 350,
    title: 'Add Sunnah Meal',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  addWindow.loadFile(path.join(__dirname, 'add.html'));
  addWindow.on('closed', () => (addWindow = null));
}

const menuTemplate = [
  {
    label: 'File',
    submenu: [
      {
        label: 'Add New Sunnah Meal',
        click() {
          createAddWindow();
        }
      },
      {
        label: 'Clear All Meals',
        click() {
          mainWindow.webContents.send('meal:clear');
        }
      },
      {
        label: 'Quit',
        accelerator: process.platform === 'darwin' ? 'Command+Q' : 'Ctrl+Q',
        click() {
          app.quit();
        }
      }
    ]
  },
  {
    label: 'Help',
    submenu: [
      {
        label: 'About Us',
        click() {
          mainWindow.webContents.send('show:about');
        }
      }
    ]
  }
];

ipcMain.on('meal:add', (e, meal) => {
  mainWindow.webContents.send('meal:add', meal);
  if (addWindow) addWindow.close();
});

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});