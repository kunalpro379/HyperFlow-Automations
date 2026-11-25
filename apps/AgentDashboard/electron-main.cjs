const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow = null;
let nodeBackendProcess = null;
let pythonCoreProcess = null;

// Set dedicated custom userData directory for Hyperflow to prevent Chromium process lock / cache collision
const userDataDir = path.join(app.getPath('appData'), 'HyperflowDesktop');
app.setPath('userData', userDataDir);

// Register custom protocol for hyperflow:// deep links
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('hyperflow', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('hyperflow');
}

const isDev = process.env.NODE_ENV === 'development';
const BACKEND_PORT = 3000;
const DASHBOARD_DEV_PORT = 5173;

function isPortActive(port, pathName = '/') {
  return new Promise((resolve) => {
    const net = require('net');
    const socket = new net.Socket();
    socket.setTimeout(400);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

async function startBackendProcesses() {
  const rootDir = path.resolve(__dirname, '../..');
  const fs = require('fs');
  let backendDir = path.join(rootDir, 'services', 'Backend');
  if (!fs.existsSync(backendDir)) {
    backendDir = path.join(rootDir, 'Backend');
  }
  let coreDir = path.join(rootDir, 'engine', 'Core');
  if (!fs.existsSync(coreDir)) {
    coreDir = path.join(rootDir, 'Core');
  }

  const backendAlreadyRunning = await isPortActive(BACKEND_PORT);
  if (backendAlreadyRunning) {
    console.log('[Hyperflow Desktop] Backend Service already running on port 3000. Reusing existing instance.');
  } else {
    console.log('[Hyperflow Desktop] Starting Node.js Backend Service...');
    try {
      nodeBackendProcess = spawn(process.platform === 'win32' ? 'node.exe' : 'node', ['server.js'], {
        cwd: backendDir,
        shell: false,
        stdio: 'inherit',
        env: { ...process.env, PORT: String(BACKEND_PORT), SKIP_LICENSE_CHECK: 'false' }
      });

      nodeBackendProcess.on('error', (err) => {
        console.error('[Hyperflow Desktop] Node Backend failed to start:', err);
      });
    } catch (err) {
      console.error('[Hyperflow Desktop] Node Backend spawn error:', err);
    }
  }

  // Start Core engine if python is available and not already listening
  try {
    const coreRunning = await isPortActive(8000);
    if (!coreRunning) {
      const pythonExe = process.platform === 'win32' ? 'python.exe' : 'python';
      pythonCoreProcess = spawn(pythonExe, ['main.py'], {
        cwd: coreDir,
        shell: false,
        stdio: 'ignore'
      });
    }
  } catch (e) {
    console.log('[Hyperflow Desktop] Python Core notice:', e.message);
  }
}

function handleDeepLinkUrl(urlStr) {
  if (!urlStr || !mainWindow) return;
  console.log('[Hyperflow Desktop] Received deep link URL:', urlStr);

  try {
    const parsed = new URL(urlStr);
    // Support hyperflow://auth?access_token=... or hyperflow://auth#access_token=...
    const params = new URLSearchParams(parsed.search || parsed.hash.replace(/^#/, ''));
    const accessToken = params.get('access_token') || params.get('token');
    const refreshToken = params.get('refresh_token');

    if (accessToken) {
      mainWindow.webContents.send('auth-callback', {
        accessToken,
        refreshToken,
        rawUrl: urlStr
      });
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  } catch (err) {
    console.error('[Hyperflow Desktop] Failed to parse deep link URL:', err);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    frame: false, // Frameless Cursor / VS Code titlebar style
    backgroundColor: '#0a0a0c',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false
    },
    icon: path.join(__dirname, 'public', 'HyperflowLogo.png'),
    show: false
  });

  // Gracefully show window once ready to prevent white flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Window control IPC handlers
  ipcMain.handle('window-minimize', () => mainWindow?.minimize());
  ipcMain.handle('window-maximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    } else {
      mainWindow.maximize();
      return true;
    }
  });
  ipcMain.handle('window-close', () => mainWindow?.close());
  ipcMain.handle('window-is-maximized', () => mainWindow?.isMaximized() || false);
  ipcMain.handle('open-external', (_, targetUrl) => {
    if (targetUrl) shell.openExternal(targetUrl);
  });

  // Load URL
  if (isDev) {
    mainWindow.loadURL(`http://localhost:${DASHBOARD_DEV_PORT}`);
  } else {
    // In production or packaged mode, connect to local Express server or direct build
    isPortActive(BACKEND_PORT).then((active) => {
      if (active) {
        mainWindow.loadURL(`http://localhost:${BACKEND_PORT}`);
      } else {
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
      }
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Enable DevTools Shortcuts (Ctrl+Shift+I, F12)
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
        mainWindow.webContents.toggleDevTools();
        event.preventDefault();
      }
      if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
        mainWindow.webContents.reload();
        event.preventDefault();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Ensure single instance lock for desktop application
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine) => {
    // User tried to run a second instance, or clicked hyperflow:// link
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    const deepLinkUrl = commandLine.find(arg => arg.startsWith('hyperflow://'));
    if (deepLinkUrl) {
      handleDeepLinkUrl(deepLinkUrl);
    }
  });

  app.whenReady().then(() => {
    startBackendProcesses();
    createWindow();

    // Check Windows process arguments for initial deep link launch
    const initialUrl = process.argv.find(arg => arg.startsWith('hyperflow://'));
    if (initialUrl) {
      setTimeout(() => handleDeepLinkUrl(initialUrl), 1000);
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('open-url', (event, url) => {
  event.preventDefault();
  handleDeepLinkUrl(url);
});

app.on('will-quit', () => {
  if (nodeBackendProcess) {
    try { nodeBackendProcess.kill(); } catch (e) {}
  }
  if (pythonCoreProcess) {
    try { pythonCoreProcess.kill(); } catch (e) {}
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
