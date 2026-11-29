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

async function waitForBackendHttp(timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const active = await isPortActive(BACKEND_PORT);
    if (active) {
      const ok = await new Promise((resolve) => {
        const req = http.get(`http://localhost:${BACKEND_PORT}/`, (res) => {
          res.resume();
          resolve(res.statusCode >= 200 && res.statusCode < 500);
        });
        req.setTimeout(1500, () => { req.destroy(); resolve(false); });
        req.on('error', () => resolve(false));
      });
      if (ok) return true;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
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

  const isLocalAppUrl = (targetUrl) => {
    if (!targetUrl || targetUrl === 'about:blank') return true;
    return (
      targetUrl.startsWith('http://localhost') ||
      targetUrl.startsWith('http://127.0.0.1') ||
      targetUrl.startsWith('https://localhost') ||
      targetUrl.startsWith('file://')
    );
  };

  let lastLocalAppUrl = '';

  const loadLocalAppEntry = async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (lastLocalAppUrl) {
      await mainWindow.loadURL(lastLocalAppUrl);
      return;
    }
    if (isDev) {
      await mainWindow.loadURL(`http://localhost:${DASHBOARD_DEV_PORT}`);
    } else {
      const active = await waitForBackendHttp();
      if (active) {
        await mainWindow.loadURL(`http://localhost:${BACKEND_PORT}`);
      } else {
        await mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
      }
    }
  };

  ipcMain.handle('oauth-return-to-app', async () => {
    await loadLocalAppEntry();
  });

  const injectExternalNavBar = (contents) => {
    if (!contents || contents.isDestroyed()) return;
    const currentUrl = contents.getURL();
    if (isLocalAppUrl(currentUrl)) return;

    let hostLabel = '';
    try {
      hostLabel = new URL(currentUrl).hostname || '';
    } catch (_) {
      hostLabel = '';
    }

    contents.executeJavaScript(`
      (() => {
        try {
          if (document.getElementById('hyperflow-oauth-topbar')) return;
          if (!document.body && !document.documentElement) return;

          if (!document.documentElement.dataset.hfNavPadApplied) {
            document.documentElement.dataset.hfNavPadApplied = '1';
            document.documentElement.style.paddingTop = '40px';
          }

          const bar = document.createElement('div');
          bar.id = 'hyperflow-oauth-topbar';
          bar.style.cssText = [
            'position:fixed',
            'top:0',
            'left:0',
            'right:0',
            'height:40px',
            'z-index:2147483647',
            'display:flex',
            'align-items:center',
            'justify-content:space-between',
            'padding:0 16px',
            'background:#09090b',
            'color:#fafafa',
            'border-bottom:1px solid rgba(255,255,255,0.14)',
            'font-family:Inter,system-ui,-apple-system,sans-serif',
            'font-size:12.5px',
            'box-sizing:border-box',
            '-webkit-app-region:drag'
          ].join(';');

          const backBtn = document.createElement('button');
          backBtn.id = 'hyperflow-oauth-back-btn';
          backBtn.type = 'button';
          backBtn.style.cssText = [
            'display:inline-flex',
            'align-items:center',
            'gap:7px',
            'background:transparent',
            'border:1px solid rgba(255,255,255,0.18)',
            'border-radius:0px',
            'color:#fafafa',
            'font-size:12.5px',
            'font-weight:500',
            'padding:5px 11px',
            'cursor:pointer',
            'line-height:1',
            '-webkit-app-region:no-drag'
          ].join(';');
          backBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg><span>Back</span>';
          backBtn.onmouseenter = () => { backBtn.style.background = 'rgba(255,255,255,0.1)'; };
          backBtn.onmouseleave = () => { backBtn.style.background = 'transparent'; };
          backBtn.onclick = () => {
            if (window.electronAPI && typeof window.electronAPI.returnToApp === 'function') {
              window.electronAPI.returnToApp();
            } else if (window.history.length > 1) {
              window.history.back();
            }
          };

          const titleWrap = document.createElement('div');
          titleWrap.style.cssText = 'display:flex;align-items:center;gap:8px;color:#a1a1aa;font-size:11.5px;font-weight:500;pointer-events:none;';
          titleWrap.textContent = ${JSON.stringify(hostLabel ? `Hyperflow Access · ${hostLabel}` : 'Hyperflow Access')};

          const controls = document.createElement('div');
          controls.style.cssText = 'display:flex;align-items:center;gap:4px;-webkit-app-region:no-drag;';

          const mkCtrl = (label, onClick) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = label;
            btn.style.cssText = 'width:28px;height:26px;background:transparent;border:none;color:#a1a1aa;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;';
            btn.onmouseenter = () => { btn.style.color = '#fafafa'; btn.style.background = 'rgba(255,255,255,0.08)'; };
            btn.onmouseleave = () => { btn.style.color = '#a1a1aa'; btn.style.background = 'transparent'; };
            btn.onclick = onClick;
            return btn;
          };

          controls.appendChild(mkCtrl('—', () => window.electronAPI && window.electronAPI.minimize && window.electronAPI.minimize()));
          controls.appendChild(mkCtrl('✕', () => window.electronAPI && window.electronAPI.close && window.electronAPI.close()));

          bar.appendChild(backBtn);
          bar.appendChild(titleWrap);
          bar.appendChild(controls);
          (document.body || document.documentElement).appendChild(bar);
        } catch (_) {}
      })();
    `).catch(() => {});
  };

  // Load URL
  if (isDev) {
    mainWindow.loadURL(`http://localhost:${DASHBOARD_DEV_PORT}`);
  } else {
    // In production or packaged mode, connect to local Express server or direct build
    waitForBackendHttp().then((active) => {
      if (active && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(`http://localhost:${BACKEND_PORT}`);
      } else if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
      }
    });
  }

  // If the load fails (backend still booting, etc.) retry against the backend
  mainWindow.webContents.on('did-fail-load', (_e, errorCode, _desc, validatedURL, isMainFrame) => {
    if (!isMainFrame || isDev) return;
    if (validatedURL && validatedURL.startsWith(`http://localhost:${BACKEND_PORT}`)) {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          waitForBackendHttp(10000).then((ok) => {
            if (ok) mainWindow.loadURL(`http://localhost:${BACKEND_PORT}`);
          });
        }
      }, 1500);
    }
  });

  mainWindow.webContents.on('did-navigate', (_, url) => {
    if (isLocalAppUrl(url) && url !== 'about:blank') {
      lastLocalAppUrl = url;
    } else {
      injectExternalNavBar(mainWindow.webContents);
    }
  });
  mainWindow.webContents.on('did-navigate-in-page', (_, url) => {
    if (!isLocalAppUrl(url)) injectExternalNavBar(mainWindow.webContents);
  });
  mainWindow.webContents.on('dom-ready', () => {
    const url = mainWindow.webContents.getURL();
    if (!isLocalAppUrl(url)) injectExternalNavBar(mainWindow.webContents);
  });
  mainWindow.webContents.on('did-finish-load', () => {
    const url = mainWindow.webContents.getURL();
    if (!isLocalAppUrl(url)) injectExternalNavBar(mainWindow.webContents);
  });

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
