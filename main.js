const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const AUDIO_EXT = new Set(['.mp3', '.m4a', '.aac', '.ogg', '.wav', '.flac', '.webm']);

function createWindow() {
  const win = new BrowserWindow({
    width: 520,
    height: 620,
    minWidth: 420,
    minHeight: 480,
    transparent: true,
    frame: false,
    titleBarStyle: 'hiddenInset',
    vibrancy: 'fullscreen-ui',
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  win.loadFile('index.html');
  win.once('ready-to-show', () => win.show());
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
    title: 'Выберите папку с музыкой',
  });
  if (result.canceled) return { canceled: true };
  return { path: result.filePaths[0] };
});

function getAudioFiles(dirPath, base = '') {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dirPath, e.name);
    const rel = base ? path.join(base, e.name) : e.name;
    if (e.isDirectory()) {
      files.push(...getAudioFiles(full, rel));
    } else if (AUDIO_EXT.has(path.extname(e.name).toLowerCase())) {
      files.push({ name: e.name, path: full, relative: rel, url: pathToFileURL(full).href });
    }
  }
  return files.sort((a, b) => a.relative.localeCompare(b.relative));
}

ipcMain.handle('get-files-in-folder', async (_, folderPath) => {
  try {
    const files = getAudioFiles(folderPath);
    return { ok: true, files };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

async function getFileMetadata(filePath) {
  try {
    const { parseFile } = await import('music-metadata');
    const stats = fs.statSync(filePath);
    const fileSize = stats.size;
    const metadata = await parseFile(filePath, { skipCovers: false });
    const common = metadata.common || {};
    const title = common.title || null;
    const artist = (common.artist || (common.artists && common.artists[0]) || null);
    const album = common.album || null;
    const picture = common.picture?.[0];
    let coverDataUrl = null;
    if (picture?.data) {
      const base64 = Buffer.from(picture.data).toString('base64');
      const mime = picture.format || 'image/jpeg';
      coverDataUrl = `data:${mime};base64,${base64}`;
    }
    return { title, artist, album, coverDataUrl, fileSize };
  } catch {
    return { title: null, artist: null, album: null, coverDataUrl: null, fileSize: 0 };
  }
}

ipcMain.handle('get-files-with-metadata', async (_, folderPath) => {
  try {
    const files = getAudioFiles(folderPath);
    const withMeta = await Promise.all(files.map(async (f) => {
      const { title, artist, album, coverDataUrl, fileSize } = await getFileMetadata(f.path);
      return { ...f, title, artist, album, coverDataUrl, fileSize };
    }));
    return { ok: true, files: withMeta };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('get-cover', async (_, filePath) => {
  try {
    const { parseFile } = await import('music-metadata');
    const metadata = await parseFile(filePath, { skipCovers: false });
    const picture = metadata.common?.picture?.[0];
    if (!picture?.data) return { ok: false };
    const base64 = Buffer.from(picture.data).toString('base64');
    const mime = picture.format || 'image/jpeg';
    return { ok: true, dataUrl: `data:${mime};base64,${base64}` };
  } catch {
    return { ok: false };
  }
});

ipcMain.on('window-close', () => BrowserWindow.getFocusedWindow()?.close());
ipcMain.on('window-minimize', () => BrowserWindow.getFocusedWindow()?.minimize());
