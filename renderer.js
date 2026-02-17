const audio = document.getElementById('audio');
const btnFolder = document.getElementById('btn-folder');
const folderLabel = document.getElementById('folder-label');
const playlistEl = document.getElementById('playlist');
const viewTracks = document.getElementById('view-tracks');
const viewArtist = document.getElementById('view-artist');
const viewAlbum = document.getElementById('view-album');
const playerMiniImg = document.getElementById('player-mini-img');
const playerMiniPlaceholder = document.getElementById('player-mini-placeholder');
const playerNowTitle = document.getElementById('player-now-title');
const playerNowMeta = document.getElementById('player-now-meta');
const btnPlay = document.getElementById('btn-play');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnShuffle = document.getElementById('btn-shuffle');
const btnRepeat = document.getElementById('btn-repeat');
const progress = document.getElementById('progress');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');
const volumeEl = document.getElementById('volume');
const btnClose = document.getElementById('btn-close');
const btnMinimize = document.getElementById('btn-minimize');
const artistSearch = document.getElementById('artist-search');
const albumSearch = document.getElementById('album-search');
const tracksCount = document.getElementById('tracks-count');
const tracksHeader = document.getElementById('tracks-header');
const btnBackAll = document.getElementById('btn-back-all');
const sidebarTracksCount = document.getElementById('sidebar-tracks-count');
const sidebarSize = document.getElementById('sidebar-size');
const artistList = document.getElementById('artist-list');
const albumList = document.getElementById('album-list');
const artistListHint = document.getElementById('artist-list-hint');
const albumListHint = document.getElementById('album-list-hint');

let allTracks = [];
let list = [];
let currentIndex = -1;
let folderPath = null;
let currentView = 'tracks';
let shuffleMode = false;
let repeatMode = false;

function formatTime(seconds) {
  if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = (bytes / Math.pow(k, i)).toFixed(i > 0 ? 1 : 0);
  return `${size} ${units[i]}`;
}

function setPlayIcon(playing) {
  btnPlay.textContent = playing ? '⏸' : '▶';
}

function scrollToCurrentTrack() {
  if (currentIndex < 0 || currentIndex >= allTracks.length) return;
  const playingLi = playlistEl.querySelector(`li[data-original-index="${currentIndex}"]`);
  if (playingLi) {
    playingLi.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function showAllTracks() {
  list = [...allTracks];
  renderTracksList();
  btnBackAll.hidden = true;
  tracksHeader.textContent = 'Трэки';
}

function renderTracksList() {
  playlistEl.innerHTML = '';
  list.forEach((file, i) => {
    const li = buildTrackRow(file, i);
    const originalIdx = allTracks.indexOf(file);
    li.dataset.originalIndex = originalIdx;
    if (originalIdx === currentIndex) {
      li.classList.add('playing');
    }
    playlistEl.appendChild(li);
  });
  const n = list.length;
  tracksCount.textContent = n ? `${n} ${n === 1 ? 'трек' : n < 5 ? 'трека' : 'треков'}` : '';
  if (currentView === 'tracks' && currentIndex >= 0) {
    setTimeout(scrollToCurrentTrack, 100);
  }
}

function setActiveView(viewId) {
  currentView = viewId;
  viewTracks.hidden = viewId !== 'tracks';
  viewArtist.hidden = viewId !== 'artist';
  viewAlbum.hidden = viewId !== 'album';
  document.querySelectorAll('.sidebar-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === viewId);
  });
  if (viewId === 'artist') buildArtistList(artistSearch.value);
  if (viewId === 'album') buildAlbumList(albumSearch.value);
  if (viewId === 'tracks' && currentIndex >= 0) {
    setTimeout(scrollToCurrentTrack, 100);
  }
}

function buildTrackRow(file, i) {
  const li = document.createElement('li');
  li.dataset.index = i;
  const originalIdx = allTracks.indexOf(file);
  li.addEventListener('click', () => {
    if (originalIdx >= 0) playIndex(originalIdx);
  });

  const num = document.createElement('span');
  num.className = 'track-num';
  num.textContent = i + 1;

  const cover = document.createElement('div');
  cover.className = 'track-cover';
  if (file.coverDataUrl) {
    const img = document.createElement('img');
    img.src = file.coverDataUrl;
    img.alt = '';
    cover.appendChild(img);
  } else {
    cover.classList.add('track-cover-empty');
    cover.textContent = '?';
  }

  const info = document.createElement('div');
  info.className = 'track-info';
  const titleEl = document.createElement('div');
  titleEl.className = 'track-title';
  titleEl.textContent = file.title || file.name;
  const artistEl = document.createElement('div');
  artistEl.className = 'track-artist';
  artistEl.textContent = file.artist || '—';
  info.appendChild(titleEl);
  info.appendChild(artistEl);

  li.appendChild(num);
  li.appendChild(cover);
  li.appendChild(info);
  return li;
}

function loadPlaylist(files) {
  allTracks = files;
  list = [...allTracks];
  currentIndex = -1;
  renderTracksList();
  btnBackAll.hidden = true;
  tracksHeader.textContent = 'Трэки';
  playerNowTitle.textContent = '—';
  playerNowMeta.textContent = list.length ? 'Выберите трек' : 'Добавьте папку с музыкой';
  setPlayIcon(false);
  progress.value = 0;
  timeCurrent.textContent = '0:00';
  timeTotal.textContent = '0:00';
  setCover(null);
  setPlayerMiniCover(null);
  updateSidebarStats();
  buildArtistList();
  buildAlbumList();
}

function updateSidebarStats() {
  const count = allTracks.length;
  sidebarTracksCount.textContent = count || '—';
  if (count > 0) {
    const totalSize = allTracks.reduce((sum, file) => sum + (file.fileSize || 0), 0);
    sidebarSize.textContent = formatFileSize(totalSize);
  } else {
    sidebarSize.textContent = '—';
  }
}

function normalizeSearch(s) {
  if (!s || typeof s !== 'string') return '';
  return s
    .toLowerCase()
    .trim()
    .replace(/ё/g, 'е');
}

function matchQuery(str, query) {
  if (!query) return true;
  const n = normalizeSearch(str || '');
  const q = normalizeSearch(query);
  return n.includes(q);
}

function buildArtistList(filterQuery) {
  artistList.innerHTML = '';
  if (list.length === 0) {
    artistListHint.textContent = 'Выберите папку с музыкой';
    artistListHint.hidden = false;
    return;
  }
  const byArtist = new Map();
  list.forEach((file) => {
    const name = file.artist || 'Неизвестный артист';
    if (!byArtist.has(name)) byArtist.set(name, []);
    byArtist.get(name).push(file);
  });
  let entries = [...byArtist.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const q = (filterQuery || '').trim();
  if (q) {
    const qn = normalizeSearch(q);
    entries = entries.filter(([name, tracks]) => {
      if (matchQuery(name, q)) return true;
      return tracks.some((t) => matchQuery(t.title || t.name, q));
    });
  }
  artistListHint.hidden = entries.length > 0;
  artistListHint.textContent = q ? `Ничего не найдено по запросу «${q}»` : '';
  entries.forEach(([name, tracks]) => {
    const li = document.createElement('li');
    const cover = document.createElement('div');
    cover.className = 'item-cover';
    const firstWithCover = tracks.find((t) => t.coverDataUrl);
    if (firstWithCover?.coverDataUrl) {
      const img = document.createElement('img');
      img.src = firstWithCover.coverDataUrl;
      img.alt = '';
      cover.appendChild(img);
    } else {
      cover.textContent = '?';
    }
    const info = document.createElement('div');
    info.style.minWidth = '0';
    info.style.flex = '1';
    const nameEl = document.createElement('div');
    nameEl.className = 'item-name';
    nameEl.textContent = name;
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    meta.textContent = `${tracks.length} ${tracks.length === 1 ? 'трек' : tracks.length < 5 ? 'трека' : 'треков'}`;
    info.appendChild(nameEl);
    info.appendChild(meta);
    li.appendChild(cover);
    li.appendChild(info);
    li.addEventListener('click', () => {
      const idx = list.indexOf(tracks[0]);
      if (idx >= 0) playIndex(idx);
      setActiveView('tracks');
    });
    artistList.appendChild(li);
  });
}

function buildAlbumList(filterQuery) {
  albumList.innerHTML = '';
  if (list.length === 0) {
    albumListHint.textContent = 'Выберите папку с музыкой';
    albumListHint.hidden = false;
    return;
  }
  const byAlbum = new Map();
  list.forEach((file) => {
    const name = file.album || 'Без альбома';
    if (!byAlbum.has(name)) byAlbum.set(name, []);
    byAlbum.get(name).push(file);
  });
  let entries = [...byAlbum.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const q = (filterQuery || '').trim();
  if (q) {
    entries = entries.filter(([name, tracks]) => {
      if (matchQuery(name, q)) return true;
      const artist = tracks[0]?.artist || '';
      if (matchQuery(artist, q)) return true;
      return tracks.some((t) => matchQuery(t.title || t.name, q));
    });
  }
  albumListHint.hidden = entries.length > 0;
  albumListHint.textContent = q ? `Ничего не найдено по запросу «${q}»` : '';
  entries.forEach(([name, tracks]) => {
    const li = document.createElement('li');
    const cover = document.createElement('div');
    cover.className = 'item-cover';
    const firstWithCover = tracks.find((t) => t.coverDataUrl);
    if (firstWithCover?.coverDataUrl) {
      const img = document.createElement('img');
      img.src = firstWithCover.coverDataUrl;
      img.alt = '';
      cover.appendChild(img);
    } else {
      cover.textContent = '?';
    }
    const info = document.createElement('div');
    info.style.minWidth = '0';
    info.style.flex = '1';
    const nameEl = document.createElement('div');
    nameEl.className = 'item-name';
    nameEl.textContent = name;
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const artistName = tracks[0]?.artist || '—';
    meta.textContent = `${artistName} · ${tracks.length} ${tracks.length === 1 ? 'трек' : tracks.length < 5 ? 'трека' : 'треков'}`;
    info.appendChild(nameEl);
    info.appendChild(meta);
    li.appendChild(cover);
    li.appendChild(info);
    li.addEventListener('click', () => {
      const albumName = name;
      list = tracks;
      renderTracksList();
      btnBackAll.hidden = false;
      tracksHeader.textContent = albumName;
      setActiveView('tracks');
      if (currentIndex >= 0 && allTracks[currentIndex] && tracks.includes(allTracks[currentIndex])) {
        setTimeout(scrollToCurrentTrack, 100);
      }
    });
    albumList.appendChild(li);
  });
}

function setPlayerMiniCover(dataUrl) {
  playerMiniImg.removeAttribute('src');
  playerMiniImg.hidden = true;
  playerMiniPlaceholder.hidden = false;
  if (dataUrl) {
    playerMiniImg.src = dataUrl;
    playerMiniImg.hidden = false;
    playerMiniPlaceholder.hidden = true;
  }
}

async function setCover(filePath) {
  setPlayerMiniCover(null);
  if (!filePath) return;
  const result = await window.electronAPI.getCover(filePath);
  if (result.ok && result.dataUrl) setPlayerMiniCover(result.dataUrl);
}

function playIndex(index) {
  if (index < 0 || index >= allTracks.length) return;
  currentIndex = index;
  const file = allTracks[currentIndex];
  audio.src = file.url;
  audio.loop = repeatMode;
  audio.play().catch(() => {});
  const title = file.title || file.name;
  const meta = [file.artist, file.album].filter(Boolean).join(' — ') || '—';
  playerNowTitle.textContent = title;
  playerNowMeta.textContent = meta;
  setPlayIcon(true);
  setCover(file.path);
  playlistEl.querySelectorAll('li').forEach((li) => {
    const origIdx = parseInt(li.dataset.originalIndex || '-1');
    li.classList.toggle('playing', origIdx === currentIndex);
  });
  if (currentView === 'tracks') {
    setTimeout(scrollToCurrentTrack, 100);
  }
}

function playPause() {
  if (allTracks.length === 0) return;
  if (currentIndex < 0) playIndex(0);
  else if (audio.paused) audio.play();
  else audio.pause();
}

function prev() {
  if (allTracks.length === 0) return;
  playIndex(currentIndex <= 0 ? allTracks.length - 1 : currentIndex - 1);
}

function next() {
  if (allTracks.length === 0) return;
  let idx;
  if (shuffleMode) {
    idx = Math.floor(Math.random() * allTracks.length);
  } else {
    idx = currentIndex >= allTracks.length - 1 ? 0 : currentIndex + 1;
  }
  playIndex(idx);
}

btnFolder.addEventListener('click', async () => {
  const result = await window.electronAPI.selectFolder();
  if (result.canceled) return;
  folderPath = result.path;
  folderLabel.textContent = 'Загрузка…';
  const { ok, files, error } = await window.electronAPI.getFilesWithMetadata(folderPath);
  if (!ok) {
    folderLabel.textContent = 'Ошибка: ' + error;
    return;
  }
  folderLabel.textContent = folderPath.split(/[/\\]/).pop() || folderPath;
  loadPlaylist(files);
});

artistSearch.addEventListener('input', () => buildArtistList(artistSearch.value));
albumSearch.addEventListener('input', () => buildAlbumList(albumSearch.value));

btnBackAll.addEventListener('click', () => {
  showAllTracks();
});

document.querySelectorAll('.sidebar-item').forEach((btn) => {
  btn.addEventListener('click', () => setActiveView(btn.dataset.view));
});

audio.addEventListener('play', () => setPlayIcon(true));
audio.addEventListener('pause', () => setPlayIcon(false));

audio.addEventListener('timeupdate', () => {
  const p = audio.duration ? (100 * audio.currentTime / audio.duration) : 0;
  progress.value = p;
  timeCurrent.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('loadedmetadata', () => {
  timeTotal.textContent = formatTime(audio.duration);
});

audio.addEventListener('ended', () => {
  if (repeatMode) return;
  next();
});

progress.addEventListener('input', () => {
  if (!audio.duration) return;
  audio.currentTime = (progress.value / 100) * audio.duration;
});

btnPlay.addEventListener('click', playPause);
btnPrev.addEventListener('click', prev);
btnNext.addEventListener('click', next);

btnShuffle.addEventListener('click', () => {
  shuffleMode = !shuffleMode;
  btnShuffle.classList.toggle('active', shuffleMode);
});

btnRepeat.addEventListener('click', () => {
  repeatMode = !repeatMode;
  btnRepeat.classList.toggle('active', repeatMode);
  if (audio.src) audio.loop = repeatMode;
});

volumeEl.addEventListener('input', () => {
  audio.volume = volumeEl.value / 100;
});

btnClose.addEventListener('click', () => window.electronAPI.closeWindow());
btnMinimize.addEventListener('click', () => window.electronAPI.minimizeWindow());
