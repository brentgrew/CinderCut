const { app, BrowserWindow, Menu, ipcMain, desktopCapturer, session } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'Cinder Cut — Video Editor',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    backgroundColor: '#0f1117',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  Menu.setApplicationMenu(null);

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Query screens and windows separately so Windows desktopCapturer returns ALL displays & open windows
ipcMain.handle('get-desktop-sources', async () => {
  const [screens, windows] = await Promise.all([
    desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: false,
    }),
    desktopCapturer.getSources({
      types: ['window'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: false,
    }),
  ]);

  const mapSource = (s, kind) => ({
    id: s.id,
    name: s.name || (kind === 'screen' ? 'Display' : 'Window'),
    kind,
    thumbnail: s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '',
  });

  const screenItems = screens.map((s) => mapSource(s, 'screen'));
  const windowItems = windows
    .filter((s) => s.name && s.name.trim().length > 0)
    .map((s) => mapSource(s, 'window'));

  return [...screenItems, ...windowItems];
});

app.whenReady().then(() => {
  // Enable native OS screen/window picker for getDisplayMedia as well
  session.defaultSession.setDisplayMediaRequestHandler(
    async (_request, callback) => {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      callback({ video: sources[0], audio: 'loopback' });
    },
    { useSystemPicker: true }
  );

  createWindow();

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
