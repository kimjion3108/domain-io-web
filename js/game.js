/* 영역전개 io - 게임 엔진 + UI (솔로 / 2인 팀전 / 실시간 멀티플레이) */
(() => {
  'use strict';

  const AV = window.DIO_AVATARS;
  const PALETTES = AV.PALETTES;
  const MASCOTS = AV.AVATARS;
  const BOT_PALETTES = AV.BOT_PALETTES;

  // ---- Storage (key-per-item) ----
  const storage = {
    get(k, d) {
      try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(k, String(v)); } catch {}
    }
  };

  // ---- Local photo avatars (기기 로컬에만 저장) ----
  let photoP1 = AV.readPhoto();
  let photoP2 = storage.get('dio_photo2_v1', '');
  let photoThumbCache = '';

  const faceImgs = {};
  function loadFace(key, src) {
    const img = new Image();
    img.src = src;
    faceImgs[key] = img;
    return img;
  }
  for (const m of MASCOTS) loadFace(m.id, AV.svgUrl(m.id));

  function refreshLocalPhotos() {
    if (photoP1) loadFace('photo', photoP1); else delete faceImgs.photo;
    if (photoP2) loadFace('photo2', photoP2); else delete faceImgs.photo2;
  }
  refreshLocalPhotos();

  // ---- DOM ----
  const $ = id => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const miniCanvas = $('minimap');
  const miniCtx = miniCanvas.getContext('2d');
  const hud = $('hud');
  const hudBox1 = $('hudBox1');
  const hudBox2 = $('hudBox2');
  const p1Badge = $('p1Badge');
  const splitDivider = $('splitDivider');
  const hudDot = $('hudDot');
  const hudPct = $('hudPct');
  const hudKills = $('hudKills');
  const hudBoost = $('hudBoost');
  const hudDot2 = $('hudDot2');
  const hudPct2 = $('hudPct2');
  const hudKills2 = $('hudKills2');
  const hudBoost2 = $('hudBoost2');
  const teamBar = $('teamBar');
  const teamBluePct = $('teamBluePct');
  const teamRedPct = $('teamRedPct');
  const teamTimerEl = $('teamTimer');
  const respawnBlueEl = $('respawnBlue');
  const respawnRedEl = $('respawnRed');
  const boardEl = $('board');
  const startOverlay = $('startOverlay');
  const endOverlay = $('endOverlay');
  const socialOverlay = $('socialOverlay');
  const lobbyOverlay = $('lobbyOverlay');
  const scanOverlay = $('scanOverlay');
  const cropOverlay = $('cropOverlay');
  const tabSolo = $('tabSolo');
  const tabPvp = $('tabPvp');
  const skinGrid = $('skinGrid');
  const hintLine = $('hintLine');
  const nameInput = $('nameInput');
  const attackLineInput = $('attackLineInput');
  const playBtn = $('playBtn');
  const photoBtn = $('photoBtn');
  const photoFile = $('photoFile');
  const friendBtn = $('friendBtn');
  const retryBtn = $('retryBtn');
  const backHomeBtn = $('backHomeBtn');
  const btnMute = $('btnMute');
  const btnHome = $('btnHome');
  const bestTag = $('bestTag');
  const resultTitle = $('resultTitle');
  const statPct = $('statPct');
  const statKills = $('statKills');
  const statBest = $('statBest');
  const lblStat1 = $('lblStat1');
  const lblStat2 = $('lblStat2');
  const lblStat3 = $('lblStat3');
  const toastEl = $('toast');
  const buffBanner = $('buffBanner');
  const buffPill = $('buffPill');
  const buffPillIcon = $('buffPillIcon');
  const buffPillName = $('buffPillName');
  const buffPillTime = $('buffPillTime');
  const buffPillBar = $('buffPillBar');
  const streakEl = $('streakBanner');

  let toastTimer = null;
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1700);
  }

  // 연속 처치 스트릭 배너 (더불 킬 / 트리플 킬 / 전설의 등장)
  let streakTimer = null;
  function showKillStreak(n) {
    if (!streakEl || !n || n < 2) return;
    const label = n >= 4 ? '전설의 등장!' : n === 3 ? '트리플 킬!' : '더블 킬!';
    streakEl.textContent = label;
    streakEl.style.color = n >= 4 ? '#fde047' : n === 3 ? '#fdba74' : '#a5f3fc';
    streakEl.classList.remove('show');
    void streakEl.offsetWidth;
    streakEl.classList.add('show');
    clearTimeout(streakTimer);
    streakTimer = setTimeout(() => streakEl.classList.remove('show'), 1500);
    playTone(n >= 4 ? 980 : n === 3 ? 860 : 740, 0.16, 'triangle', 0.09, 260);
  }

  // ---- Audio ----
  let audioCtx = null;
  function playTone(freq, dur, type = 'sine', vol = 0.08, slide = 0) {
    if (muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audioCtx.currentTime + dur);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }

  // ---- Selection state ----
  let bestPct = parseFloat(storage.get('dio_best_pct', storage.get('p2_best_pct', '0'))) || 0;
  let totalWins = parseInt(storage.get('dio_wins', storage.get('p2_wins', '0')), 10) || 0;
  let savedName = storage.get('dio_name', '') || storage.get('p2_name', '');
  let attackLine = storage.get('dio_attack_line', '');
  let photoPrivate = storage.get('dio_photo_private', '1') !== '0';
  let muted = storage.get('dio_muted', '0') === '1';
  let gameMode = 'solo'; // 'solo' | 'pvp' | 'online'
  let pvpPickTarget = 1;

  function getSkinList() {
    const arr = MASCOTS.map(m => ({ id: m.id, label: m.label, src: AV.svgUrl(m.id), palette: m.palette, hue: m.hue }));
    if (photoP1) arr.push({ id: 'photo', label: '내 사진', src: photoP1, palette: PALETTES.blue });
    if (photoP2) arr.push({ id: 'photo2', label: 'P2 사진', src: photoP2, palette: PALETTES.red });
    return arr;
  }
  function getSkinDef(id) {
    const list = getSkinList();
    const found = list.find(s => s.id === id);
    if (found) return found;
    const m = MASCOTS[0];
    return { id: m.id, label: m.label, src: AV.svgUrl(m.id), palette: m.palette, hue: m.hue };
  }
  let selectedSkinId = storage.get('dio_skin', 'cloud');
  if (!getSkinList().some(s => s.id === selectedSkinId)) selectedSkinId = 'cloud';
  let selectedSkin2Id = storage.get('dio_skin2', 'flame');
  if (!getSkinList().some(s => s.id === selectedSkin2Id) || selectedSkin2Id === selectedSkinId) {
    const other = getSkinList().find(s => s.id !== selectedSkinId);
    selectedSkin2Id = other ? other.id : 'flame';
  }

  function refreshBestTag() {
    bestTag.textContent = `최고 ${bestPct.toFixed(1)}% | 우승 ${totalWins}회`;
  }
  function updateMuteBtn() {
    btnMute.textContent = muted ? '🔇' : '🔊';
  }
  function refreshPhotoBtn() {
    if (gameMode === 'pvp') {
      const isP2 = pvpPickTarget === 2;
      const has = isP2 ? !!photoP2 : !!photoP1;
      photoBtn.classList.toggle('on', has);
      photoBtn.innerHTML = `📷 ${isP2 ? 'P2' : 'P1'} ${has ? '사진 바꾸기' : '내 사진 올리기'}` + (has ? ' <span class="x" id="photoClear">✕</span>' : '');
    } else {
      photoBtn.classList.toggle('on', !!photoP1);
      photoBtn.innerHTML = `📷 ${photoP1 ? '내 사진 바꾸기 (사용 중)' : '내 사진 올리기'}` + (photoP1 ? ' <span class="x" id="photoClear">✕</span>' : '');
    }
  }
  function refreshModeUI() {
    tabSolo.classList.toggle('active', gameMode !== 'pvp');
    tabPvp.classList.toggle('active', gameMode === 'pvp');
    nameInput.style.display = gameMode === 'pvp' ? 'none' : 'block';
    if (gameMode === 'solo') {
      hintLine.textContent = '캐릭터를 골라 주세요';
    } else if (gameMode === 'pvp') {
      hintLine.textContent = (pvpPickTarget === 1 ? 'P1(아래) 캐릭터를 선택' : 'P2(위) 캐릭터를 선택') + ' (한 폰 2인 분할 대전)';
    }
    refreshPhotoBtn();
    renderSkinPicker();
  }

  function renderSkinPicker() {
    skinGrid.innerHTML = '';
    for (const s of getSkinList()) {
      const btn = document.createElement('button');
      const isP1 = s.id === selectedSkinId;
      const isP2 = gameMode === 'pvp' && s.id === selectedSkin2Id;
      btn.className = 'skin-btn' + (isP1 ? ' p1' : '') + (isP2 ? ' p2' : '');
      const img = document.createElement('img');
      img.src = s.src;
      img.alt = s.label;
      img.style.border = `3px solid ${s.palette.main}`;
      btn.appendChild(img);

      const sn = document.createElement('span');
      sn.className = 'sname';
      sn.textContent = s.label;
      btn.appendChild(sn);

      const b1 = document.createElement('span');
      b1.className = 'badge b1';
      b1.textContent = 'P1';
      btn.appendChild(b1);
      const b2 = document.createElement('span');
      b2.className = 'badge b2';
      b2.textContent = 'P2';
      btn.appendChild(b2);

      btn.addEventListener('click', () => {
        if (gameMode !== 'pvp') {
          selectedSkinId = s.id;
          storage.set('dio_skin', s.id);
        } else {
          if (pvpPickTarget === 1) {
            if (s.id === selectedSkin2Id) {
              selectedSkin2Id = selectedSkinId === s.id ? (getSkinList().find(x => x.id !== s.id) || s).id : selectedSkinId;
              storage.set('dio_skin2', selectedSkin2Id);
            }
            selectedSkinId = s.id;
            storage.set('dio_skin', s.id);
            pvpPickTarget = 2;
          } else {
            if (s.id === selectedSkinId) {
              const alt = selectedSkin2Id === s.id ? (getSkinList().find(x => x.id !== s.id) || s).id : selectedSkin2Id;
              selectedSkinId = alt;
              storage.set('dio_skin', selectedSkinId);
            }
            selectedSkin2Id = s.id;
            storage.set('dio_skin2', s.id);
            pvpPickTarget = 1;
          }
        }
        refreshModeUI();
        playTone(520, 0.06, 'triangle', 0.06);
      });
      skinGrid.appendChild(btn);
    }
  }

  tabSolo.addEventListener('click', () => { gameMode = 'solo'; refreshModeUI(); });
  tabPvp.addEventListener('click', () => { gameMode = 'pvp'; pvpPickTarget = 1; refreshModeUI(); });

  nameInput.value = savedName;
  nameInput.addEventListener('input', () => {
    storage.set('dio_name', nameInput.value.trim());
    if (net.role === 'host' || net.role === 'guest') trackPresence();
    if (hasPlayerId) trackDirectory();
  });
  if (attackLineInput) {
    attackLineInput.value = attackLine;
    attackLineInput.addEventListener('input', () => {
      attackLine = attackLineInput.value.slice(0, 20);
      storage.set('dio_attack_line', attackLine);
      if (net.role === 'host' || net.role === 'guest') trackPresence();
    });
  }
  refreshBestTag();
  updateMuteBtn();
  refreshModeUI();

  // ---- World & Grid Constants ----
  const CELL = 4;
  const GRID = 440;
  const HALF = GRID / 2;
  const WORLD_SIZE = GRID * CELL; // 1760
  const WORLD_R = HALF * CELL - 8;
  const GRID_R_CELLS = WORLD_R / CELL;
  const GRID_R2 = GRID_R_CELLS * GRID_R_CELLS;

  // 영토 벡터 캔버스 해상도: 1024는 고DPI 폰에서 크게 확대되어 테두리가 뭉개졌다.
  // 2048로 올려 색칠 가장자리를 선명하게 유지한다.
  const V_SIZE = 2048;
  const V_SCALE = V_SIZE / WORLD_SIZE;
  // 아래쪽 그림자 층은 테두리 바로 밑에 살짝 비치는 용도라 1024면 충분하고, 갱신 비용을 줄인다.
  const SIDE_SIZE = 1024;
  const V_HALF = WORLD_SIZE / 2;

  const WALL_BOOST_BAND = 74;
  const WALL_BOOST_PLAYER = 1.15;
  const WALL_BOOST_BOT = 0.55;

  const PAD_RADIUS = 26;
  const PAD_BLAST_R = 152;
  const PAD_HOLD_SEC = 3.0;
  const EXPAND_DUR = 1.05;
  const MAX_PADS = 3;
  const CLASH_DURATION = 0.56;

  const OWNER_EMPTY = 0;
  const OWNER_OOB = 255;

  const owner = new Uint8Array(GRID * GRID);
  const visited = new Uint8Array(GRID * GRID);
  const bfsQueue = new Int32Array(GRID * GRID);
  let totalPlayableCells = 0;

  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = SIDE_SIZE;
  sideCanvas.height = SIDE_SIZE;
  const sideCtx = sideCanvas.getContext('2d');

  const sideScratch = document.createElement('canvas');
  sideScratch.width = SIDE_SIZE;
  sideScratch.height = SIDE_SIZE;
  const sideScratchCtx = sideScratch.getContext('2d');

  const scratchCanvas = document.createElement('canvas');
  scratchCanvas.width = V_SIZE;
  scratchCanvas.height = V_SIZE;
  const scratchCtx = scratchCanvas.getContext('2d');

  let sideDirty = true;
  let territoryDirty = false; // host: broadcast grid when changed

  function toVX(wx) { return (wx + V_HALF) * V_SCALE; }
  function toVY(wy) { return (wy + V_HALF) * V_SCALE; }

  function createVectorCanvas() {
    const c = document.createElement('canvas');
    c.width = V_SIZE;
    c.height = V_SIZE;
    return { canvas: c, ctx: c.getContext('2d') };
  }

  function vectorStampDisc(wx, wy, rWorld, id) {
    const cx = toVX(wx), cy = toVY(wy), r = rWorld * V_SCALE;
    for (const e of entities) {
      const vc = e.vCtx;
      if (!vc) continue;
      vc.save();
      vc.beginPath();
      vc.arc(cx, cy, r, 0, Math.PI * 2);
      if (e.id === id) {
        vc.globalCompositeOperation = 'source-over';
        vc.fillStyle = e.palette.main;
        vc.fill();
      } else {
        vc.globalCompositeOperation = 'destination-out';
        vc.fillStyle = '#000';
        vc.fill();
      }
      vc.restore();
    }
    sideDirty = true;
    territoryDirty = true;
  }

  function vectorStampPolygon(pts, id) {
    if (pts.length < 3) return;
    for (const e of entities) {
      const vc = e.vCtx;
      if (!vc) continue;
      vc.save();
      vc.beginPath();
      vc.moveTo(toVX(pts[0].x), toVY(pts[0].y));
      for (let i = 1; i < pts.length; i++) vc.lineTo(toVX(pts[i].x), toVY(pts[i].y));
      vc.closePath();
      if (e.id === id) {
        vc.globalCompositeOperation = 'source-over';
        vc.fillStyle = e.palette.main;
        vc.fill();
        vc.strokeStyle = e.palette.main;
        vc.lineWidth = Math.max(1.5, 2.6 * V_SCALE);
        vc.lineJoin = 'round';
        vc.stroke();
      } else {
        vc.globalCompositeOperation = 'destination-out';
        vc.fillStyle = '#000';
        vc.fill();
        vc.strokeStyle = '#000';
        vc.lineWidth = Math.max(1.5, 2.6 * V_SCALE);
        vc.lineJoin = 'round';
        vc.stroke();
      }
      vc.restore();
    }
    sideDirty = true;
    territoryDirty = true;
  }

  function vectorStampTrail(pts, endX, endY, radiusWorld, id) {
    if (pts.length < 1) return;
    const lw = radiusWorld * 2 * V_SCALE;
    for (const e of entities) {
      const vc = e.vCtx;
      if (!vc) continue;
      vc.save();
      vc.lineCap = 'round';
      vc.lineJoin = 'round';
      vc.lineWidth = lw;
      vc.beginPath();
      vc.moveTo(toVX(pts[0].x), toVY(pts[0].y));
      for (let i = 1; i < pts.length; i++) vc.lineTo(toVX(pts[i].x), toVY(pts[i].y));
      vc.lineTo(toVX(endX), toVY(endY));
      if (e.id === id) {
        vc.globalCompositeOperation = 'source-over';
        vc.strokeStyle = e.palette.main;
      } else {
        vc.globalCompositeOperation = 'destination-out';
        vc.strokeStyle = '#000';
      }
      vc.stroke();
      vc.restore();
    }
    sideDirty = true;
    territoryDirty = true;
  }

  function vectorStampCells(cellIndices, id) {
    if (cellIndices.length === 0) return;
    const r = (CELL * 0.96) * V_SCALE;
    for (const e of entities) {
      const vc = e.vCtx;
      if (!vc) continue;
      vc.save();
      if (e.id === id) {
        vc.globalCompositeOperation = 'source-over';
        vc.fillStyle = e.palette.main;
      } else {
        vc.globalCompositeOperation = 'destination-out';
        vc.fillStyle = '#000';
      }
      vc.beginPath();
      for (let k = 0; k < cellIndices.length; k++) {
        const idx = cellIndices[k];
        const gx = idx % GRID;
        const gy = (idx - gx) / GRID;
        const wx = (gx + 0.5 - HALF) * CELL;
        const wy = (gy + 0.5 - HALF) * CELL;
        const cx = toVX(wx), cy = toVY(wy);
        vc.moveTo(cx + r, cy);
        vc.arc(cx, cy, r, 0, Math.PI * 2);
      }
      vc.fill();
      vc.restore();
    }
    sideDirty = true;
    territoryDirty = true;
  }

  function rebuildSideCanvas() {
    sideCtx.clearRect(0, 0, SIDE_SIZE, SIDE_SIZE);
    for (const e of entities) {
      if (!e.vCanvas) continue;
      sideScratchCtx.save();
      sideScratchCtx.globalCompositeOperation = 'source-over';
      sideScratchCtx.clearRect(0, 0, SIDE_SIZE, SIDE_SIZE);
      sideScratchCtx.drawImage(e.vCanvas, 0, 0, SIDE_SIZE, SIDE_SIZE);
      sideScratchCtx.globalCompositeOperation = 'source-in';
      sideScratchCtx.fillStyle = e.palette.side;
      sideScratchCtx.fillRect(0, 0, SIDE_SIZE, SIDE_SIZE);
      sideScratchCtx.restore();
      sideCtx.drawImage(sideScratch, 0, 0);
    }
    sideDirty = false;
  }

  function initArena() {
    totalPlayableCells = 0;
    for (let gy = 0; gy < GRID; gy++) {
      const dy = gy + 0.5 - HALF;
      for (let gx = 0; gx < GRID; gx++) {
        const dx = gx + 0.5 - HALF;
        const idx = gy * GRID + gx;
        if (dx * dx + dy * dy <= GRID_R2) {
          owner[idx] = OWNER_EMPTY;
          totalPlayableCells++;
        } else {
          owner[idx] = OWNER_OOB;
        }
      }
    }
    sideCtx.clearRect(0, 0, SIDE_SIZE, SIDE_SIZE);
    sideDirty = true;
    territoryDirty = true;
  }

  function getOwnerAt(wx, wy) {
    const gx = Math.floor(wx / CELL + HALF);
    const gy = Math.floor(wy / CELL + HALF);
    if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return OWNER_OOB;
    return owner[gy * GRID + gx];
  }

  function stampDiscLogic(wx, wy, radiusWorld, id) {
    const cgx = wx / CELL + HALF;
    const cgy = wy / CELL + HALF;
    const rc = radiusWorld / CELL;
    const rc2 = rc * rc;
    const x0 = Math.max(0, Math.floor(cgx - rc));
    const x1 = Math.min(GRID - 1, Math.ceil(cgx + rc));
    const y0 = Math.max(0, Math.floor(cgy - rc));
    const y1 = Math.min(GRID - 1, Math.ceil(cgy + rc));
    for (let gy = y0; gy <= y1; gy++) {
      const dy = gy + 0.5 - cgy;
      for (let gx = x0; gx <= x1; gx++) {
        const dx = gx + 0.5 - cgx;
        if (dx * dx + dy * dy <= rc2) {
          const idx = gy * GRID + gx;
          if (owner[idx] !== OWNER_OOB && owner[idx] !== id) {
            owner[idx] = id;
            territoryDirty = true;
          }
        }
      }
    }
  }

  function stampDisc(wx, wy, radiusWorld, id) {
    stampDiscLogic(wx, wy, radiusWorld, id);
    vectorStampDisc(wx, wy, radiusWorld, id);
  }

  function stampSegmentLogic(x0, y0, x1, y1, radiusWorld, id) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / (CELL * 0.6)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      stampDiscLogic(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radiusWorld, id);
    }
  }

  // 닫힌 궤적 다각형을 논리 그리드(owner[])에도 정확히 채워 넣어 시각/판정을 100% 일치시킨다
  const polyMask = document.createElement('canvas');
  polyMask.width = GRID; polyMask.height = GRID;
  const polyMaskCtx = polyMask.getContext('2d', { willReadFrequently: true });
  function stampPolygonLogic(pts, id) {
    if (pts.length < 3) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const pt of pts) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const pad = CELL * 2;
    const gx0 = Math.max(0, Math.floor((minX - pad) / CELL + HALF));
    const gx1 = Math.min(GRID - 1, Math.ceil((maxX + pad) / CELL + HALF));
    const gy0 = Math.max(0, Math.floor((minY - pad) / CELL + HALF));
    const gy1 = Math.min(GRID - 1, Math.ceil((maxY + pad) / CELL + HALF));
    const bw = gx1 - gx0 + 1, bh = gy1 - gy0 + 1;
    if (bw <= 0 || bh <= 0) return;
    // 마스크 캔버스는 항상 (0,0)부터 bw×bh 영역에만 그리고 읽는다.
    // (gx0, gy0)를 빼고 그리면서 (gx0, gy0)에서 읽던 이전 코드는 좌표가 어긋나
    // 로직(owner)과 벡터(vCanvas)가 서로 다른 칸을 칠하는 원인이었다.
    polyMaskCtx.setTransform(1, 0, 0, 1, 0, 0);
    polyMaskCtx.clearRect(0, 0, bw, bh);
    // world → grid pixel: px = wx / CELL + HALF - gx0 ,  py = wy / CELL + HALF - gy0
    polyMaskCtx.setTransform(1 / CELL, 0, 0, 1 / CELL, HALF - gx0, HALF - gy0);
    polyMaskCtx.beginPath();
    polyMaskCtx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) polyMaskCtx.lineTo(pts[i].x, pts[i].y);
    polyMaskCtx.closePath();
    polyMaskCtx.fillStyle = '#ffffff';
    polyMaskCtx.fill();
    // 벡터 폴리곤 테두리(vectorStampPolygon: max(1.5, 2.6*V_SCALE)px)와 같은 두께를 월드 단위로 사용
    polyMaskCtx.lineWidth = Math.max(1.5 / V_SCALE, 2.6);
    polyMaskCtx.lineJoin = 'round';
    polyMaskCtx.strokeStyle = '#ffffff';
    polyMaskCtx.stroke();
    polyMaskCtx.setTransform(1, 0, 0, 1, 0, 0);
    const img = polyMaskCtx.getImageData(0, 0, bw, bh).data;
    let changed = false;
    for (let y = 0; y < bh; y++) {
      const rowOff = (gy0 + y) * GRID + gx0;
      for (let x = 0; x < bw; x++) {
        if (img[(y * bw + x) * 4 + 3] > 64) {
          const idx = rowOff + x;
          if (owner[idx] !== OWNER_OOB && owner[idx] !== id) {
            owner[idx] = id;
            changed = true;
          }
        }
      }
    }
    if (changed) territoryDirty = true;
  }

  // 영토가 잘려 여러 섬으로 나뉘면 가장 큰 섬만 남기고 고아 섬을 지운다.
  // 팀전에서는 산 팀원이 서 있는 섬은 무조건 보존한다.
  const pruneComp = new Int32Array(GRID * GRID);
  function pruneSplitIslands() {
    pruneComp.fill(0);
    const groups = new Map();
    let cid = 0;
    for (let i = 0; i < owner.length; i++) {
      const o = owner[i];
      if (o === OWNER_EMPTY || o === OWNER_OOB || pruneComp[i] !== 0) continue;
      const oe = entityById.get(o);
      if (!oe) continue;
      const key = isTeamMode() ? oe.team : oe.id;
      cid++;
      let grp = groups.get(key);
      if (!grp) { grp = { comps: [], largest: null }; groups.set(key, grp); }
      const comp = { id: cid, size: 0, protect: false, cells: [] };
      let head = 0, tail = 0;
      bfsQueue[tail++] = i;
      pruneComp[i] = cid;
      while (head < tail) {
        const cur = bfsQueue[head++];
        comp.size++;
        comp.cells.push(cur);
        const gx = cur % GRID;
        const gy = (cur - gx) / GRID;
        const tryN = n => {
          const o2 = owner[n];
          if (o2 === OWNER_EMPTY || o2 === OWNER_OOB || pruneComp[n] !== 0) return;
          const oe2 = entityById.get(o2);
          if (!oe2) return;
          if ((isTeamMode() ? oe2.team : oe2.id) !== key) return;
          pruneComp[n] = cid;
          bfsQueue[tail++] = n;
        };
        if (gx > 0) tryN(cur - 1);
        if (gx + 1 < GRID) tryN(cur + 1);
        if (gy > 0) tryN(cur - GRID);
        if (gy + 1 < GRID) tryN(cur + GRID);
      }
      grp.comps.push(comp);
      if (!grp.largest || comp.size > grp.largest.size) grp.largest = comp;
    }
    if (groups.size === 0) return;
    // 살아 있는 캐릭터가 서 있는 섬은 보존
    for (const e of entities) {
      if (!e.alive) continue;
      const key = isTeamMode() ? e.team : e.id;
      const grp = groups.get(key);
      if (!grp) continue;
      const gx = Math.floor(e.x / CELL + HALF);
      const gy = Math.floor(e.y / CELL + HALF);
      if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
      const cid2 = pruneComp[gy * GRID + gx];
      if (cid2 > 0) {
        const comp = grp.comps.find(c => c.id === cid2);
        if (comp) comp.protect = true;
      }
    }
    let removed = 0;
    const r = (CELL * 0.96) * V_SCALE;
    for (const [key, grp] of groups) {
      const keep = new Set([grp.largest.id]);
      for (const c of grp.comps) if (c.protect) keep.add(c.id);
      const entList = entities.filter(en => (isTeamMode() ? en.team : en.id) === key);
      for (const c of grp.comps) {
        if (keep.has(c.id)) continue;
        removed += c.cells.length;
        for (const en of entList) {
          const vc = en.vCtx;
          if (!vc) continue;
          vc.save();
          vc.globalCompositeOperation = 'destination-out';
          vc.fillStyle = '#000';
          vc.beginPath();
          for (const idx of c.cells) {
            const gx = idx % GRID;
            const gy = (idx - gx) / GRID;
            const cx = toVX((gx + 0.5 - HALF) * CELL);
            const cy = toVY((gy + 0.5 - HALF) * CELL);
            vc.moveTo(cx + r * 1.15, cy);
            vc.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
          }
          vc.fill();
          vc.restore();
        }
        for (const idx of c.cells) owner[idx] = OWNER_EMPTY;
      }
    }
    if (removed > 0) {
      sideDirty = true;
      territoryDirty = true;
      recountAll();
    }
  }

  // ---- Game State ----
  let entities = [];
  let entityById = new Map();
  let particles = [];
  let floats = [];
  let shockwaves = [];
  let clashes = [];
  let pads = [];
  let expansions = [];
  let padRespawnTimer = 1.5;

  let mode = 'title';
  let cam1 = { x: 0, y: 0, zoom: 1.0 };
  let cam2 = { x: 0, y: 0, zoom: 1.0 };
  let shakeTime = 0, shakeMag = 0;
  let leaderId = 0;
  let lastLeaderboardUpdate = 0;
  let lastMinimapUpdate = 0;
  let teamTimeLeft = 90;
  let teamEnding = false;

  // ---- 싱글플레이 2분마다 밸런스 뽑기 버프 ----
  const SOLO_BUFF_INTERVAL = 120; // 초
  const SOLO_BUFFS = [
    { id: 'speed', name: '스피드 업', icon: '⚡', dur: 10, color: '#f59e0b', desc: '이동속도 +45%' },
    { id: 'invincible', name: '무적', icon: '🛡️', dur: 5, color: '#60a5fa', desc: '어떤 공격에도 죽지 않음' },
    { id: 'territory', name: '영토 가시', icon: '🌵', dur: 8, color: '#f472b6', desc: '내 땅에 들어온 적 즉시 KO' },
  ];
  let soloBuffTimer = 0;
  let soloBuff = null; // { def, t, dur }
  let buffDraw = null; // { t, phase, chosen, lastIcon, rollDur, landDur, outDur }

  const BLUE_TEAM = { main: '#3b82f6', side: '#1d4ed8', trail: '#93c5fd', light: '#60a5fa' };
  const RED_TEAM = { main: '#ef4444', side: '#b91c1c', trail: '#fca5a5', light: '#f87171' };

  function isSameTeam(a, b) {
    if (!a || !b) return false;
    return a.team === b.team && (a.team === 'blue' || a.team === 'red');
  }
  function setTeamHud(on) {
    teamTimerEl.classList.toggle('on', on);
    // 인라인 top이 CSS의 safe-area 여백을 덮어쓰면 상태 바에 첫 줄(1위/플레이어)이 가려진다.
    boardEl.style.top = on ? 'calc(env(safe-area-inset-top) + 112px)' : '';
    if (!on) {
      teamTimerEl.classList.remove('warn');
      respawnBlueEl.classList.remove('on');
      respawnRedEl.classList.remove('on');
    }
  }

  function isTeamMode() {
    return gameMode === 'pvp' || gameMode === 'online';
  }
  // 팀전에서는 같은 팀의 땅을 하나의 영토로 취급한다
  function isTeamTerritory(e, ownerId) {
    if (ownerId === e.id) return true;
    if (!isTeamMode()) return false;
    if (ownerId === OWNER_EMPTY || ownerId === OWNER_OOB) return false;
    const oe = entityById.get(ownerId);
    return !!(oe && isSameTeam(oe, e));
  }

  function createEntity(id, name, palette, faceId, controlType, team) {
    const vc = createVectorCanvas();
    return {
      id, name, palette, faceId,
      team: team || id,
      controlType,
      isBot: controlType === 'bot',
      vCanvas: vc.canvas,
      vCtx: vc.ctx,
      alive: true,
      respawnTimer: 0,
      x: 0, y: 0, angle: 0, targetAngle: 0,
      baseSpeed: controlType === 'bot' ? 156 : 172,
      wallBoost: 0, wasBoosting: false, boostTrailTick: 0, wallBoostDir: 0, wallFlipHold: 0,
      turnSpeed: 5.8,
      outside: false,
      trail: [],
      cells: 0, pct: 0,
      aiTimer: 0, aiState: 'expand', aiCurve: 0,
      justCaptured: 0,
      kills: 0,
      killStreak: 0, lastKillAt: 0,
      clashRef: null, clashCooldown: 0,
      holdingPad: null, expandingRef: null,
      jumpZ: 0, jumpScale: 1, padLastTick: 4,
      capturedFaces: [],
      posHistory: [],
      cid: '',
      attackLine: '',
      bubble: null,
    };
  }

  const BOT_LINES = ['여기 내 땅!', '영역전개!', '아깝다', '도망쳐~', '내가 다 먹는다!', '퉁! 퉁! 퉁!'];
  function currentAttackLine() {
    const v = (attackLineInput.value || attackLine || '').trim().slice(0, 20);
    return v || '영역전개!';
  }
  function say(e, forceLine) {
    if (!e || !e.alive) return;
    let line = forceLine || e.attackLine;
    if (e.isBot || !line) line = BOT_LINES[Math.floor(Math.random() * BOT_LINES.length)];
    line = String(line).slice(0, 20);
    e.bubble = { text: line, t: 1.8, max: 1.8 };
    netEvents.push({ k: 'say', id: e.id, tx: line });
  }

  // ---- Safe spawn: 남의 땅 위에 생기거나 부활하지 않는다 ----
  function ownerBelongsTo(e, o) {
    if (o === OWNER_EMPTY || o === OWNER_OOB) return false;
    if (o === e.id) return true;
    if (!isTeamMode()) return false;
    const oe = entityById.get(o);
    return !!(oe && oe.team === e.team);
  }

  // 스폰 디스크(반지름 48) 안쪽이 전부 빈 땅(need='empty') 또는 내 팀 땅(need='team')이어야 한다
  function spawnDiscClear(x, y, e, need) {
    if (Math.hypot(x, y) > WORLD_R - 40) return false;
    const cgx = x / CELL + HALF, cgy = y / CELL + HALF;
    const rc = 48 / CELL + 0.35;
    const rc2 = rc * rc;
    const x0 = Math.max(0, Math.floor(cgx - rc)), x1 = Math.min(GRID - 1, Math.ceil(cgx + rc));
    const y0 = Math.max(0, Math.floor(cgy - rc)), y1 = Math.min(GRID - 1, Math.ceil(cgy + rc));
    for (let gy = y0; gy <= y1; gy++) {
      const dy = gy + 0.5 - cgy;
      for (let gx = x0; gx <= x1; gx++) {
        const dx = gx + 0.5 - cgx;
        if (dx * dx + dy * dy > rc2) continue;
        const o = owner[gy * GRID + gx];
        if (o === OWNER_OOB) return false;
        if (need === 'team') {
          if (!ownerBelongsTo(e, o)) return false;
        } else if (o !== OWNER_EMPTY) {
          return false;
        }
      }
    }
    return true;
  }

  function findNearestEnemyDist(x, y, e) {
    let minD = 1e9;
    for (const other of entities) {
      if (other === e || !other.alive) continue;
      if (isTeamMode() && other.team === e.team) continue;
      const dd = Math.hypot(other.x - x, other.y - y);
      if (dd < minD) minD = dd;
    }
    return minD;
  }

  // 중립(빈) 땅에서만: 싱글 봇 부활, 새 봇/새 플레이어 첫 스폰, 타이틀 데모용
  function findNeutralSpawnPoint(e, minDist = 165) {
    for (let tries = 0; tries < 120; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = WORLD_R * (0.22 + Math.random() * 0.56);
      const x = Math.cos(ang) * dist, y = Math.sin(ang) * dist;
      if (!spawnDiscClear(x, y, e, 'empty')) continue;
      let ok = true;
      for (const other of entities) {
        if (other === e || !other.alive) continue;
        if (Math.hypot(other.x - x, other.y - y) < minDist) { ok = false; break; }
      }
      if (ok) return { x, y };
    }
    // 넓게 훑기: 스폰 디스크 전체가 빈 땅인 곳 중 적과 가장 먼 곳
    let best = null, bestScore = -1;
    const stride = 8;
    for (let gy = 0; gy < GRID; gy += stride) {
      for (let gx = 0; gx < GRID; gx += stride) {
        if (owner[gy * GRID + gx] !== OWNER_EMPTY) continue;
        const x = (gx + 0.5 - HALF) * CELL, y = (gy + 0.5 - HALF) * CELL;
        if (!spawnDiscClear(x, y, e, 'empty')) continue;
        const score = findNearestEnemyDist(x, y, e) + (WORLD_R - Math.hypot(x, y)) * 0.12;
        if (score > bestScore) { bestScore = score; best = { x, y }; }
      }
    }
    if (best) return best;
    // 최후 fallback: 빈 땅 한 칸이라도 있으면 그 근처
    for (let gy = 0; gy < GRID; gy += 2) {
      for (let gx = 0; gx < GRID; gx += 2) {
        if (owner[gy * GRID + gx] === OWNER_EMPTY) {
          return { x: (gx + 0.5 - HALF) * CELL, y: (gy + 0.5 - HALF) * CELL };
        }
      }
    }
    const ang = Math.random() * Math.PI * 2;
    return { x: Math.cos(ang) * WORLD_R * 0.3, y: Math.sin(ang) * WORLD_R * 0.3 };
  }

  // 팀전 부활: 반드시 '우리 팀 땅' 안쪽에서만. 살아 있는 팀원 가까운 곳을 먼저 찾는다
  function findTeamSpawnPoint(e) {
    const mate = entities.find(x => x.alive && x.team === e.team && x.id !== e.id);
    if (mate) {
      const rings = [46, 62, 80, 100, 124, 150, 182, 218, 260, 310];
      for (const rad of rings) {
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2 + rad * 0.37;
          const x = mate.x + Math.cos(ang) * rad, y = mate.y + Math.sin(ang) * rad;
          if (spawnDiscClear(x, y, e, 'team')) return { x, y };
        }
      }
    }
    // 팀 영토 전체 훑기: 디스크가 전부 팀 땅인 곳 중 팀원과 가까운 곳
    let best = null, bestScore = -Infinity;
    const stride = 6;
    for (let gy = 0; gy < GRID; gy += stride) {
      for (let gx = 0; gx < GRID; gx += stride) {
        if (!ownerBelongsTo(e, owner[gy * GRID + gx])) continue;
        const x = (gx + 0.5 - HALF) * CELL, y = (gy + 0.5 - HALF) * CELL;
        if (!spawnDiscClear(x, y, e, 'team')) continue;
        const score = mate ? -Math.hypot(mate.x - x, mate.y - y) : Math.hypot(x, y);
        if (score > bestScore) { bestScore = score; best = { x, y }; }
      }
    }
    if (best) return best;
    // 최후: 팀 땅 아무 칸이라도 (팀원과 가장 가까운 팀 땅 칸)
    let fallback = null, fbDist = Infinity;
    for (let gy = 0; gy < GRID; gy += 4) {
      for (let gx = 0; gx < GRID; gx += 4) {
        if (!ownerBelongsTo(e, owner[gy * GRID + gx])) continue;
        const x = (gx + 0.5 - HALF) * CELL, y = (gy + 0.5 - HALF) * CELL;
        const dd = mate ? Math.hypot(mate.x - x, mate.y - y) : Math.hypot(x, y);
        if (dd < fbDist) { fbDist = dd; fallback = { x, y }; }
      }
    }
    if (fallback) return fallback;
    return findNeutralSpawnPoint(e, 120);
  }

  function resolveSpawnPos(e) {
    if (isTeamMode() && mode === 'playing') return findTeamSpawnPoint(e);
    return findNeutralSpawnPoint(e, 165);
  }

  function spawnEntity(e, fixedPos = null) {
    const pos = fixedPos || resolveSpawnPos(e);
    e.x = pos.x; e.y = pos.y;
    e.angle = Math.random() * Math.PI * 2;
    e.targetAngle = e.angle;
    e.alive = true;
    e.outside = false;
    e.trail.length = 0;
    e.wallBoost = 0;
    e.wasBoosting = false;
    e.wallBoostDir = 0;
    e.wallFlipHold = 0;
    e.clashRef = null;
    e.clashCooldown = 0.8;
    e.holdingPad = null;
    e.expandingRef = null;
    e.jumpZ = 0; e.jumpScale = 1;
    e.capturedFaces = [];
    e.killStreak = 0; e.lastKillAt = 0;
    e.posHistory = [{ x: e.x, y: e.y }];
    e.aiState = 'expand';
    e.aiTimer = 1.0 + Math.random() * 1.4;
    e.aiCurve = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.8);
    stampDisc(e.x, e.y, 48, e.id);
    recountAll();
  }

  function clearEntityTerritory(e) {
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] === e.id) owner[i] = OWNER_EMPTY;
    }
    if (e.vCtx) e.vCtx.clearRect(0, 0, V_SIZE, V_SIZE);
    sideDirty = true;
    territoryDirty = true;
  }

  function recountAll() {
    for (const e of entities) e.cells = 0;
    for (let i = 0; i < owner.length; i++) {
      const o = owner[i];
      if (o > 0 && o < OWNER_OOB) {
        const e = entityById.get(o);
        if (e) e.cells++;
      }
    }
    let bestC = -1, bestId = 0;
    for (const e of entities) {
      e.pct = totalPlayableCells ? (e.cells / totalPlayableCells) * 100 : 0;
      if (e.alive && e.cells > bestC) { bestC = e.cells; bestId = e.id; }
    }
    leaderId = bestId;
  }

  // ---- Random 3-second Hold Expansion Pads ----
  function spawnPad() {
    for (let tries = 0; tries < 50; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = WORLD_R * (0.12 + Math.random() * 0.66);
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      let ok = true;
      for (const p of pads) {
        if (Math.hypot(p.x - x, p.y - y) < 220) { ok = false; break; }
      }
      if (!ok) continue;
      for (const e of entities) {
        if (e.alive && Math.hypot(e.x - x, e.y - y) < 90) { ok = false; break; }
      }
      if (ok) {
        pads.push({ x, y, holder: null, timer: 0, pulse: Math.random() * Math.PI * 2, cooldown: 0.4, curR: 0, stage: 0 });
        return;
      }
    }
    const ang = Math.random() * Math.PI * 2;
    pads.push({ x: Math.cos(ang) * 200, y: Math.sin(ang) * 200, holder: null, timer: 0, pulse: 0, cooldown: 0.4, curR: 0, stage: 0 });
  }

  // ---- Flood-fill capture ----
  function captureLoop(e) {
    const prevCells = e.cells;
    const polyPts = e.trail.slice();
    polyPts.push({ x: e.x, y: e.y });

    if (e.trail.length > 0) {
      let px = e.trail[0].x, py = e.trail[0].y;
      stampDiscLogic(px, py, CELL * 2.1, e.id);
      for (let i = 1; i < e.trail.length; i++) {
        const pt = e.trail[i];
        stampSegmentLogic(px, py, pt.x, pt.y, CELL * 2.1, e.id);
        px = pt.x; py = pt.y;
      }
      stampSegmentLogic(px, py, e.x, e.y, CELL * 2.1, e.id);
    }

    visited.fill(0);
    let compCount = 0;
    let largestComp = 0;
    let largestSize = -1;

    for (let i = 0; i < owner.length; i++) {
      if (owner[i] === OWNER_OOB || isTeamTerritory(e, owner[i]) || visited[i] !== 0) continue;
      compCount++;
      const tag = compCount < 255 ? compCount : 254;
      let head = 0, tail = 0;
      bfsQueue[tail++] = i;
      visited[i] = tag;
      while (head < tail) {
        const cur = bfsQueue[head++];
        const gx = cur % GRID;
        const gy = (cur - gx) / GRID;
        if (gx > 0) { const n = cur - 1; if (visited[n] === 0 && owner[n] !== OWNER_OOB && !isTeamTerritory(e, owner[n])) { visited[n] = tag; bfsQueue[tail++] = n; } }
        if (gx + 1 < GRID) { const n = cur + 1; if (visited[n] === 0 && owner[n] !== OWNER_OOB && !isTeamTerritory(e, owner[n])) { visited[n] = tag; bfsQueue[tail++] = n; } }
        if (gy > 0) { const n = cur - GRID; if (visited[n] === 0 && owner[n] !== OWNER_OOB && !isTeamTerritory(e, owner[n])) { visited[n] = tag; bfsQueue[tail++] = n; } }
        if (gy + 1 < GRID) { const n = cur + GRID; if (visited[n] === 0 && owner[n] !== OWNER_OOB && !isTeamTerritory(e, owner[n])) { visited[n] = tag; bfsQueue[tail++] = n; } }
      }
      if (tag < 254 && tail > largestSize) { largestSize = tail; largestComp = tag; }
    }

    const newlyFilled = [];
    if (compCount > 1) {
      for (let i = 0; i < owner.length; i++) {
        const v = visited[i];
        if (v !== 0 && v !== largestComp) {
          owner[i] = e.id;
          newlyFilled.push(i);
        }
      }
      territoryDirty = true;
    }

    vectorStampTrail(e.trail, e.x, e.y, CELL * 2.1, e.id);
    if (newlyFilled.length > 0) vectorStampCells(newlyFilled, e.id);
    if (polyPts.length >= 3) {
      stampPolygonLogic(polyPts, e.id);
      vectorStampPolygon(polyPts, e.id);
    }
    // 적 영토가 잘려 고아 섬이 생겼으면 정리(가장 큰 섬 + 산 캐릭터가 있는 섬만 유지)
    if (isTeamMode() || gameMode === 'solo') pruneSplitIslands();

    e.trail.length = 0;
    e.outside = false;
    e.justCaptured = 0.24;
    recountAll();

    const gainedPct = ((e.cells - prevCells) / totalPlayableCells) * 100;

    for (const other of entities) {
      if (!other.alive || other.id === e.id || isSameTeam(other, e)) continue;
      if (isTeamTerritory(e, getOwnerAt(other.x, other.y)) && other.cells === 0) {
        killEntity(other, e);
      }
    }

    if (!e.isBot && gainedPct >= 1.2) {
      playTone(360 + Math.min(360, gainedPct * 18), 0.13, 'triangle', 0.08, 140);
      addFloat(e.x, e.y - 28, `+${gainedPct.toFixed(1)}%`, e.palette.main);
    }
    if (gainedPct >= 0.8) netEvents.push({ k: 'cap', x: Math.round(e.x), y: Math.round(e.y), tx: `+${gainedPct.toFixed(1)}%`, c: e.palette.main });

    checkWin(e);
  }

  function checkWin(e) {
    if (mode !== 'playing') return;
    if (gameMode !== 'solo') {
      if (gameMode === 'online' && net.role === 'host') checkOnlineWin();
      return;
    }
    if (!e.isBot && e.pct >= 99.0) {
      e.pct = 100;
      totalWins++;
      storage.set('dio_wins', totalWins);
      finishGame(e, true);
    }
  }

  function spawnBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 215;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4.5 + Math.random() * 7.5,
        color,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  function addFloat(x, y, text, color) {
    floats.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }

  function startClash(a, b) {
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const midOwner = getOwnerAt(mx, my);
    const midE = entityById.get(midOwner);
    let winner = a, loser = b;
    let homeTurf = false;
    if (midE && (midOwner === a.id || isSameTeam(midE, a))) { winner = a; loser = b; homeTurf = true; }
    else if (midE && (midOwner === b.id || isSameTeam(midE, b))) { winner = b; loser = a; homeTurf = true; }
    else if (Math.abs(a.pct - b.pct) > 1.2) { winner = a.pct >= b.pct ? a : b; loser = winner === a ? b : a; }
    else { winner = Math.random() < 0.5 ? a : b; loser = winner === a ? b : a; }

    const clash = { a, b, winner, loser, homeTurf, mx, my, timer: CLASH_DURATION, tickTimer: 0 };
    a.clashRef = clash;
    b.clashRef = clash;
    if (a.holdingPad) { a.holdingPad.holder = null; a.holdingPad.timer = 0; a.holdingPad = null; }
    if (b.holdingPad) { b.holdingPad.holder = null; b.holdingPad.timer = 0; b.holdingPad = null; }
    clashes.push(clash);
    netEvents.push({ k: 'cl', x: Math.round(mx), y: Math.round(my) });

    shockwaves.push({ x: mx, y: my, r: 12, maxR: 58, color: '#facc15', life: 0.35, maxLife: 0.35, lineWidth: 6 });
    if (!a.isBot || !b.isBot) {
      shakeTime = 0.28; shakeMag = 6;
      playTone(480, 0.08, 'square', 0.08, -120);
    }
  }

  // 처치자의 영토로 흡수: 경계 1px 틈(안티앨리어싱 이음새) 없이 이어 붙인다
  function transferTerritoryVisual(victim, killer) {
    if (!victim.vCanvas || !killer.vCtx) return;
    scratchCtx.save();
    scratchCtx.setTransform(1, 0, 0, 1, 0, 0);
    scratchCtx.globalCompositeOperation = 'source-over';
    scratchCtx.clearRect(0, 0, V_SIZE, V_SIZE);
    scratchCtx.drawImage(victim.vCanvas, 0, 0);
    scratchCtx.globalCompositeOperation = 'source-in';
    scratchCtx.fillStyle = killer.palette.main;
    scratchCtx.fillRect(0, 0, V_SIZE, V_SIZE);
    scratchCtx.restore();
    killer.vCtx.save();
    killer.vCtx.setTransform(1, 0, 0, 1, 0, 0);
    killer.vCtx.globalCompositeOperation = 'source-over';
    killer.vCtx.imageSmoothingEnabled = false;
    for (const off of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) {
      killer.vCtx.drawImage(scratchCanvas, off[0], off[1]);
    }
    killer.vCtx.restore();
    if (victim.vCtx) {
      victim.vCtx.save();
      victim.vCtx.setTransform(1, 0, 0, 1, 0, 0);
      victim.vCtx.clearRect(0, 0, V_SIZE, V_SIZE);
      victim.vCtx.restore();
    }
    sideDirty = true;
    territoryDirty = true;
  }

  // ---- 싱글플레이 뽑기 버프 ----
  function hasSoloBuff(e, type) {
    return !!(soloBuff && soloBuff.def.id === type && e && e.id === 1 &&
      gameMode === 'solo' && mode === 'playing' && e.alive);
  }
  function resetSoloBuffs() {
    soloBuffTimer = 0;
    soloBuff = null;
    buffDraw = null;
    if (buffBanner) { buffBanner.className = 'buff-banner'; buffBanner.innerHTML = ''; }
    if (buffPill) buffPill.classList.remove('on');
  }
  function startSoloBuffDraw() {
    const chosen = Math.floor(Math.random() * SOLO_BUFFS.length);
    buffDraw = { t: 0, phase: 'roll', chosen, lastIcon: -1, rollDur: 1.15, landDur: 2.3, outDur: 0.35 };
    playTone(520, 0.08, 'triangle', 0.07, 120);
  }
  function applySoloBuff(def) {
    soloBuff = { def, t: def.dur, dur: def.dur };
    const me = entityById.get(1);
    if (me && me.alive) addFloat(me.x, me.y - 46, `${def.icon} ${def.name}!`, def.color);
    playTone(760, 0.14, 'triangle', 0.09, 220);
    setTimeout(() => playTone(1040, 0.16, 'sine', 0.07, 120), 90);
  }
  function updateSoloBuffs(dt) {
    if (gameMode !== 'solo' || mode !== 'playing') return;
    const me = entityById.get(1);
    // 뽑기 연출 (룰렛처럼 번갈아 보이다가 당첨 버프로 멈춤)
    if (buffDraw) {
      const d = buffDraw;
      d.t += dt;
      if (d.phase === 'roll') {
        const idx = Math.floor(d.t * 18) % SOLO_BUFFS.length;
        if (idx !== d.lastIcon) {
          d.lastIcon = idx;
          const b = SOLO_BUFFS[idx];
          buffBanner.className = 'buff-banner on rolling';
          buffBanner.innerHTML = `<span class="bb-label">뽑기!</span><span class="bb-main" style="color:${b.color}">${b.icon} ${b.name}?</span>`;
          playTone(420 + idx * 130, 0.04, 'square', 0.04);
        }
        if (d.t >= d.rollDur) {
          d.phase = 'land'; d.t = 0;
          const b = SOLO_BUFFS[d.chosen];
          buffBanner.className = 'buff-banner on landed';
          buffBanner.innerHTML = `<span class="bb-label">${b.icon} ${b.name}!</span><span class="bb-desc" style="color:${b.color}">${b.desc} (${b.dur}초)</span>`;
          applySoloBuff(b);
        }
      } else if (d.phase === 'land') {
        if (d.t >= d.landDur) { d.phase = 'out'; d.t = 0; buffBanner.className = 'buff-banner out'; }
      } else if (d.phase === 'out') {
        if (d.t >= d.outDur) { buffDraw = null; buffBanner.className = 'buff-banner'; buffBanner.innerHTML = ''; }
      }
    }
    // 2분 타이머
    soloBuffTimer += dt;
    if (soloBuffTimer >= SOLO_BUFF_INTERVAL) {
      soloBuffTimer -= SOLO_BUFF_INTERVAL;
      if (!buffDraw) startSoloBuffDraw();
    }
    // 활성 버프 카운트다운
    if (soloBuff) {
      soloBuff.t -= dt;
      if (soloBuff.t <= 0) {
        soloBuff = null;
        buffPill.classList.remove('on');
      } else {
        const b = soloBuff.def;
        buffPill.classList.add('on');
        buffPill.style.setProperty('--bc', b.color);
        buffPillIcon.textContent = b.icon;
        buffPillName.textContent = b.name;
        buffPillTime.textContent = `${Math.ceil(soloBuff.t)}초`;
        buffPillBar.style.width = `${Math.max(0, (soloBuff.t / soloBuff.dur) * 100)}%`;
      }
    } else {
      buffPill.classList.remove('on');
    }
    // 영토 가시: 내 땅에 들어온 적은 즉시 KO
    if (me && me.alive && hasSoloBuff(me, 'territory')) {
      for (const other of entities) {
        if (!other.alive || other.id === me.id || isSameTeam(other, me)) continue;
        if (getOwnerAt(other.x, other.y) === me.id) killEntity(other, me);
      }
    }
  }

  // 싱글플레이: 살아 있는 봇이 하나도 없으면(전멸) 즉시 승리
  function checkSoloWipeWin() {
    if (mode !== 'playing' || gameMode !== 'solo') return;
    const me = entityById.get(1);
    if (!me || !me.alive) return;
    if (!entities.some(x => x.isBot && x.alive)) finishGame(me, true, 'wipe');
  }

  function killEntity(victim, killer) {
    if (!victim.alive) return;
    // 무적 버프: 어떤 이유로도 죽지 않는다
    if (hasSoloBuff(victim, 'invincible')) {
      spawnBurst(victim.x, victim.y, '#93c5fd', 6);
      return;
    }
    if (victim.holdingPad) { victim.holdingPad.holder = null; victim.holdingPad.timer = 0; victim.holdingPad = null; }
    victim.alive = false;
    victim.outside = false;
    victim.trail.length = 0;
    victim.clashRef = null;
    victim.respawnTimer = 3.0;
    spawnBurst(victim.x, victim.y, victim.palette.main, 26);
    spawnBurst(victim.x, victim.y, '#ffffff', 10);
    // 처치한 상대가 살아 있으면 상대 땅을 전부 처치자 땅으로 먹는다!
    const victor = (killer && killer.id !== victim.id && killer.alive) ? killer : null;
    if (victor) {
      for (let i = 0; i < owner.length; i++) {
        if (owner[i] === victim.id) owner[i] = victor.id;
      }
      transferTerritoryVisual(victim, victor);
    } else {
      clearEntityTerritory(victim);
    }
    recountAll();

    if (killer && killer.id !== victim.id) {
      killer.kills++;
      // 킬 스트릭 (4.5초 안에 연속 처치)
      const nowMs = performance.now();
      killer.killStreak = (nowMs - (killer.lastKillAt || 0) <= 4500) ? (killer.killStreak || 0) + 1 : 1;
      killer.lastKillAt = nowMs;
      const lastRef = killer.capturedFaces.length > 0 ? killer.capturedFaces[killer.capturedFaces.length - 1] : killer;
      killer.capturedFaces.push({
        faceId: victim.faceId,
        color: victim.palette.main,
        side: victim.palette.side,
        x: lastRef.x - Math.cos(killer.angle) * 34,
        y: lastRef.y - Math.sin(killer.angle) * 34,
      });
      if (killer.capturedFaces.length > 10) killer.capturedFaces.shift();
      netEvents.push({ k: 'ko', x: Math.round(victim.x), y: Math.round(victim.y), n: victim.name, ki: killer.id, av: victim.faceId, c: victim.palette.main, sk: killer.killStreak });
      say(killer);
      if (!killer.isBot) {
        shakeTime = 0.22; shakeMag = 7;
        playTone(580, 0.12, 'square', 0.08, 280);
        playTone(860, 0.18, 'triangle', 0.07, 160);
        addFloat(victim.x, victim.y - 24, 'KO!', '#ef4444');
        const localKiller = gameMode !== 'online' || killer.id === net.myEid;
        if (localKiller) {
          showToast(`${victim.name} 처치!`);
          showKillStreak(killer.killStreak);
        }
      }
    }

    if (mode === 'playing' && isTeamMode() && net.role !== 'guest') {
      // 2팀전: 같은 팀 전원이 죽으면 즉시 패배, 한 명이라도 살아 있으면 3초 후 부활
      const teamAlive = entities.some(x => x.alive && x.team === victim.team);
      if (!teamAlive) {
        endTeamMatch(victim.team === 'blue' ? 'red' : 'blue');
      } else if (!victim.isBot) {
        shakeTime = 0.3; shakeMag = 10;
        playTone(180, 0.3, 'sawtooth', 0.09, -90);
      }
    } else if (mode === 'playing' && !victim.isBot && gameMode === 'solo') {
      shakeTime = 0.3; shakeMag = 10;
      playTone(180, 0.3, 'sawtooth', 0.09, -90);
      finishGame(victim, false);
    } else if (mode === 'playing' && gameMode === 'solo' && victim.isBot) {
      checkSoloWipeWin();
    }
  }

  // ---- Setup local match (solo / pvp / title demo) ----
  function setupMatch(isDemo) {
    initArena();
    entities = [];
    entityById.clear();
    particles = []; floats = []; shockwaves = []; clashes = []; pads = []; expansions = [];
    padRespawnTimer = 0.4;
    netEvents = [];

    const p1Skin = getSkinDef(selectedSkinId);
    let p2Id = selectedSkin2Id !== selectedSkinId ? selectedSkin2Id : ((MASCOTS.find(m => m.id !== selectedSkinId) || MASCOTS[0]).id);
    const p2Skin = getSkinDef(p2Id);
    const typedName = (nameInput.value || '').trim().slice(0, 10);

    if (gameMode === 'pvp' && !isDemo) {
      const p1 = createEntity(1, 'P1 ' + p1Skin.label, BLUE_TEAM, p1Skin.id, 'p1', 'blue');
      const p2 = createEntity(2, 'P2 ' + p2Skin.label, RED_TEAM, p2Skin.id, 'p2', 'red');
      p1.attackLine = currentAttackLine();
      p2.attackLine = currentAttackLine();
      entities.push(p1, p2);
      entityById.set(p1.id, p1);
      entityById.set(p2.id, p2);
      spawnEntity(p1, { x: 0, y: 260 });
      spawnEntity(p2, { x: 0, y: -260 });

      const used = new Set([p1Skin.id, p2Skin.id]);
      const pvpPool = MASCOTS.filter(s => !used.has(s.id));
      for (let k = pvpPool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [pvpPool[k], pvpPool[j]] = [pvpPool[j], pvpPool[k]]; }
      const remFaces = pvpPool.slice(0, 4);
      for (let i = 0; i < remFaces.length; i++) {
        const s = remFaces[i];
        const isBlue = i % 2 === 0;
        const bot = createEntity(i + 3, s.label, isBlue ? BLUE_TEAM : RED_TEAM, s.id, 'bot', isBlue ? 'blue' : 'red');
        entities.push(bot);
        entityById.set(bot.id, bot);
        spawnEntity(bot, null);
      }
      cam1.x = p1.x; cam1.y = p1.y; cam1.zoom = 0.9;
      cam2.x = p2.x; cam2.y = p2.y; cam2.zoom = 0.9;
      hudDot.style.background = BLUE_TEAM.main;
      hudDot2.style.background = RED_TEAM.main;
    } else {
      const p1Name = isDemo ? p1Skin.label : (typedName || p1Skin.label);
      const p1 = createEntity(1, p1Name, p1Skin.palette, p1Skin.id, isDemo ? 'bot' : 'p1', 1);
      p1.attackLine = isDemo ? '' : currentAttackLine();
      entities.push(p1);
      entityById.set(p1.id, p1);
      spawnEntity(p1, { x: 0, y: 0 });
      // 23종 캐릭터 중 플레이어 복을 뺌 나머지에서 무작위 5봇만 고른다 (매 판 다른 조합)
      // 영토 색이 너무 비슷한 캐릭터(색상 차 24도 미만)는 같은 판 봇으로 겹치지 않게 한다
      const excludeId = (p1Skin.id === 'photo' || p1Skin.id === 'photo2') ? 'cloud' : p1Skin.id;
      const botPool = MASCOTS.filter(s => s.id !== excludeId);
      for (let k = botPool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [botPool[k], botPool[j]] = [botPool[j], botPool[k]]; }
      const usedHues = [];
      if (p1Skin.hue != null) usedHues.push(p1Skin.hue);
      const hueFar = h => h == null || usedHues.every(u => { const d = Math.abs(h - u); return Math.min(d, 360 - d) >= 24; });
      const remFaces = [];
      for (const s of botPool) {
        if (remFaces.length >= 5) break;
        if (!hueFar(s.hue)) continue;
        remFaces.push(s);
        if (s.hue != null) usedHues.push(s.hue);
      }
      for (const s of botPool) {
        if (remFaces.length >= 5) break;
        if (!remFaces.includes(s)) remFaces.push(s);
      }
      for (let i = 0; i < remFaces.length; i++) {
        const s = remFaces[i];
        const bot = createEntity(i + 2, s.label, s.palette, s.id, 'bot', i + 2);
        entities.push(bot);
        entityById.set(bot.id, bot);
        spawnEntity(bot, null);
      }
      cam1.x = p1.x; cam1.y = p1.y; cam1.zoom = 0.98;
      hudDot.style.background = p1Skin.palette.main;
    }

    for (let i = 0; i < MAX_PADS; i++) spawnPad();
    territoryDirty = true;
    rebuildSideCanvas();
    updateLeaderboard(true);
    drawMinimap();
  }

  function startGame() {
    mode = 'playing';
    startOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    socialOverlay.classList.add('hidden');
    lobbyOverlay.classList.add('hidden');
    hud.classList.add('active');

    const isPvp = gameMode === 'pvp';
    splitDivider.classList.toggle('active', isPvp);
    p1Badge.style.display = isPvp ? 'inline-block' : 'none';
    hudBox1.classList.toggle('p1-split', isPvp);
    hudBox2.style.display = isPvp ? 'flex' : 'none';
    teamBar.classList.toggle('on', false);
    boardEl.style.display = isPvp ? 'none' : 'flex';
    miniCanvas.style.display = 'block';
    teamTimeLeft = 90;
    teamEnding = false;
    hud.classList.toggle('team-mode', isPvp);
    hud.classList.toggle('pvp-mode', isPvp);
    setTeamHud(isPvp);

    inputAngle1 = null;
    inputAngle2 = null;
    resetSoloBuffs();
    setupMatch(false);
    playTone(440, 0.1, 'triangle', 0.07, 180);
  }

  function finishGame(targetEntity, won, reason) {
    mode = 'ended';
    pointer1 = null; pointer2 = null;
    resetSoloBuffs();
    hud.classList.remove('active');
    splitDivider.classList.remove('active');
    teamBar.classList.remove('on');

    if (gameMode === 'solo') {
      const wipeWin = won && reason === 'wipe';
      const finalPct = won ? (wipeWin ? (targetEntity ? targetEntity.pct : 0) : 100) : (targetEntity ? targetEntity.pct : 0);
      if (finalPct > bestPct) {
        bestPct = finalPct;
        storage.set('dio_best_pct', bestPct.toFixed(1));
      }
      refreshBestTag();
      resultTitle.textContent = won ? (wipeWin ? 'WIN! 👑' : '100% WIN! 👑') : 'GAME OVER';
      resultTitle.className = 'result-title' + (won ? ' win' : '');
      lblStat1.textContent = '점령률';
      lblStat2.textContent = '처치';
      lblStat3.textContent = '최고 기록';
      statPct.textContent = `${finalPct.toFixed(1)}%`;
      statKills.textContent = `${targetEntity ? targetEntity.kills : 0}`;
      statBest.textContent = `${bestPct.toFixed(1)}%`;
    } else {
      const p1 = entityById.get(1);
      const p2 = entityById.get(2);
      const winnerName = targetEntity ? targetEntity.name : '무승부';
      resultTitle.textContent = `${winnerName} 승리! 👑`;
      resultTitle.className = 'result-title win';
      lblStat1.textContent = 'P1 점령률';
      lblStat2.textContent = 'P2 점령률';
      lblStat3.textContent = '승자 처치';
      statPct.textContent = `${p1 ? p1.pct.toFixed(1) : 0}%`;
      statKills.textContent = `${p2 ? p2.pct.toFixed(1) : 0}%`;
      statBest.textContent = `${targetEntity ? targetEntity.kills : 0}`;
    }
    retryBtn.style.display = 'block';
    retryBtn.textContent = 'PLAY AGAIN';
    backHomeBtn.textContent = '캐릭터 선택';
    endOverlay.classList.remove('hidden');
  }

  // ---- Input ----
  let pointer1 = null, joy1X = 0, joy1Y = 0, inputAngle1 = null;
  let pointer2 = null, joy2X = 0, joy2Y = 0, inputAngle2 = null;
  const keys = new Set();

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && mode === 'playing') e.preventDefault();
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'playing') return;
    const isTopHalf = e.clientY < window.innerHeight * 0.5;
    if (gameMode === 'pvp' && isTopHalf) {
      if (pointer2 !== null) return;
      pointer2 = e.pointerId;
      joy2X = e.clientX; joy2Y = e.clientY;
    } else {
      if (pointer1 !== null) return;
      pointer1 = e.pointerId;
      joy1X = e.clientX; joy1Y = e.clientY;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });

  canvas.addEventListener('pointermove', e => {
    if (mode !== 'playing') return;
    const maxR = 30;
    if (e.pointerId === pointer1) {
      const dx = e.clientX - joy1X, dy = e.clientY - joy1Y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        inputAngle1 = Math.atan2(dy, dx);
        if (d > maxR) {
          joy1X = e.clientX - (dx / d) * maxR;
          joy1Y = e.clientY - (dy / d) * maxR;
        }
      }
    } else if (e.pointerId === pointer2) {
      const dx = e.clientX - joy2X, dy = e.clientY - joy2Y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        inputAngle2 = Math.atan2(dy, dx);
        if (d > maxR) {
          joy2X = e.clientX - (dx / d) * maxR;
          joy2Y = e.clientY - (dy / d) * maxR;
        }
      }
    }
  });

  function endPointer(e) {
    if (e.pointerId === pointer1) pointer1 = null;
    if (e.pointerId === pointer2) pointer2 = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  function getKeyboardAngleP1() {
    let kx = 0, ky = 0;
    if (keys.has('a') || (gameMode === 'solo' && keys.has('arrowleft'))) kx -= 1;
    if (keys.has('d') || (gameMode === 'solo' && keys.has('arrowright'))) kx += 1;
    if (keys.has('w') || (gameMode === 'solo' && keys.has('arrowup'))) ky -= 1;
    if (keys.has('s') || (gameMode === 'solo' && keys.has('arrowdown'))) ky += 1;
    return (kx === 0 && ky === 0) ? null : Math.atan2(ky, kx);
  }
  function getKeyboardAngleP2() {
    let kx = 0, ky = 0;
    if (keys.has('arrowleft')) kx -= 1;
    if (keys.has('arrowright')) kx += 1;
    if (keys.has('arrowup')) ky -= 1;
    if (keys.has('arrowdown')) ky += 1;
    return (kx === 0 && ky === 0) ? null : Math.atan2(ky, kx);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // ---- AI ----
  function findNearestOwnCell(e) {
    let bestDist = Infinity, bx = e.x, by = e.y;
    for (let gy = 4; gy < GRID; gy += 6) {
      const wy = (gy + 0.5 - HALF) * CELL;
      for (let gx = 4; gx < GRID; gx += 6) {
        if (owner[gy * GRID + gx] === e.id) {
          const wx = (gx + 0.5 - HALF) * CELL;
          const d = (wx - e.x) * (wx - e.x) + (wy - e.y) * (wy - e.y);
          if (d < bestDist) { bestDist = d; bx = wx; by = wy; }
        }
      }
    }
    return { x: bx, y: by };
  }

  function updateAI(e, dt) {
    e.aiTimer -= dt;
    const distFromCenter = Math.hypot(e.x, e.y);
    if (distFromCenter > WORLD_R - 72) {
      e.targetAngle = Math.atan2(-e.y, -e.x);
      e.aiState = 'return';
      return;
    }
    if (!e.outside && pads.length > 0 && Math.random() < 0.04) {
      for (const pad of pads) {
        if (!pad.holder && Math.hypot(pad.x - e.x, pad.y - e.y) < 160) {
          e.targetAngle = Math.atan2(pad.y - e.y, pad.x - e.x);
          return;
        }
      }
    }
    if (e.aiTimer < 1.2 && Math.random() < 0.08) {
      for (const other of entities) {
        if (!other.alive || other.id === e.id || isSameTeam(other, e) || !other.outside) continue;
        for (let i = 0; i < other.trail.length; i += 3) {
          const pt = other.trail[i];
          if (Math.hypot(pt.x - e.x, pt.y - e.y) < 115) {
            e.targetAngle = Math.atan2(pt.y - e.y, pt.x - e.x);
            e.aiState = 'hunt';
            e.aiTimer = 0.55;
            return;
          }
        }
      }
    }
    if (!e.outside) {
      if (e.aiTimer <= 0) {
        e.aiTimer = 1.1 + Math.random() * 1.4;
        e.aiCurve = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7);
      }
      e.targetAngle = e.angle + e.aiCurve * dt * 1.4;
      return;
    }
    if (e.aiState === 'expand') {
      e.targetAngle = e.angle + e.aiCurve * dt * 1.1;
      if (e.aiTimer <= 0 || e.trail.length > 52) { e.aiState = 'return'; e.aiTimer = 2.6; }
    } else {
      const home = findNearestOwnCell(e);
      e.targetAngle = Math.atan2(home.y - e.y, home.x - e.x);
      if (e.aiTimer <= 0) { e.aiState = 'return'; e.aiTimer = 1.5; }
    }
  }

  // ---- Collisions ----
  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function checkCollisions() {
    for (const attacker of entities) {
      if (!attacker.alive || attacker.clashRef || attacker.expandingRef) continue;
      for (const victim of entities) {
        if (!victim.alive || victim.id === attacker.id || isSameTeam(attacker, victim) || !victim.outside || victim.trail.length < 2) continue;
        if (victim.clashRef || victim.expandingRef) continue;
        const endIdx = victim.trail.length - 1;
        for (let i = 0; i < endIdx; i++) {
          const p1 = victim.trail[i];
          const p2 = victim.trail[i + 1];
          if (distToSegment(attacker.x, attacker.y, p1.x, p1.y, p2.x, p2.y) < 14) {
            killEntity(victim, attacker);
            break;
          }
        }
      }
    }
    for (let i = 0; i < entities.length; i++) {
      const a = entities[i];
      if (!a.alive || a.clashRef || a.expandingRef || a.clashCooldown > 0) continue;
      for (let j = i + 1; j < entities.length; j++) {
        const b = entities[j];
        if (!b.alive || isSameTeam(a, b) || b.clashRef || b.expandingRef || b.clashCooldown > 0) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 28) { startClash(a, b); break; }
      }
    }
  }

  // ---- Update (simulation: solo, pvp, online host) ----
  function update(dt) {
    updateSoloBuffs(dt);
    if (pads.length < MAX_PADS) {
      padRespawnTimer -= dt;
      if (padRespawnTimer <= 0) { spawnPad(); padRespawnTimer = 3.0; }
    }

    for (let i = pads.length - 1; i >= 0; i--) {
      const pad = pads[i];
      pad.pulse += dt * 4.5;
      if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);

      if (pad.holder) {
        const h = pad.holder;
        if (!h.alive || h.clashRef) { pad.holder = null; pad.timer = 0; pad.stage = 0; pad.curR = 0; continue; }
        pad.timer += dt;
        const t = pad.timer;

        let targetStage = 1;
        let targetR = PAD_BLAST_R * 0.42;
        let subT = t % 1.0;
        let hop = subT < 0.36 ? Math.sin((subT / 0.36) * Math.PI) * 32 : 0;
        if (t >= 2.0) {
          targetStage = 3; targetR = PAD_BLAST_R;
          hop = subT < 0.44 ? Math.sin((subT / 0.44) * Math.PI) * 60 : 0;
        } else if (t >= 1.0) {
          targetStage = 2; targetR = PAD_BLAST_R * 0.72;
          hop = subT < 0.38 ? Math.sin((subT / 0.38) * Math.PI) * 44 : 0;
        }

        if (!pad.stage) pad.stage = 0;
        if (targetStage > pad.stage) {
          const prevR = pad.curR || 12;
          pad.stage = targetStage;
          pad.curR = targetR;
          if (targetStage === 1) pad.prevCells = h.cells;

          stampDisc(pad.x, pad.y, pad.curR, h.id);
          shockwaves.push({ x: pad.x, y: pad.y, r: prevR, maxR: pad.curR + 28, color: targetStage === 3 ? '#facc15' : h.palette.light, life: 0.34, maxLife: 0.34, lineWidth: targetStage === 3 ? 12 : 8 });
          spawnBurst(pad.x, pad.y, targetStage === 3 ? '#facc15' : h.palette.main, targetStage === 3 ? 26 : 12);
          netEvents.push({ k: 'b', x: Math.round(pad.x), y: Math.round(pad.y), st: targetStage, c: targetStage === 3 ? '#facc15' : h.palette.main });

          if (!h.isBot) {
            shakeTime = targetStage === 3 ? 0.28 : 0.14;
            shakeMag = targetStage === 3 ? 10 : 5;
            const freqs = [0, 260, 390, 580];
            playTone(freqs[targetStage], targetStage === 3 ? 0.22 : 0.13, 'triangle', 0.11, 140);
            addFloat(pad.x, pad.y - 46 - targetStage * 6, targetStage === 3 ? '퉁!!' : '퉁!', '#f59e0b');
          }
        }

        h.jumpZ = hop;
        h.jumpScale = 1 + (hop / 130);

        if (pad.curR > 0) {
          for (const other of entities) {
            if (!other.alive || other.id === h.id || isSameTeam(other, h)) continue;
            if (Math.hypot(other.x - pad.x, other.y - pad.y) <= pad.curR) killEntity(other, h);
          }
        }

        if (pad.timer >= PAD_HOLD_SEC) {
          recountAll();
          const gainedPct = ((h.cells - (pad.prevCells || h.cells)) / totalPlayableCells) * 100;
          if (!h.isBot && gainedPct >= 0.5) addFloat(pad.x, pad.y - 42, `+${gainedPct.toFixed(1)}%`, h.palette.main);
          h.holdingPad = null;
          h.jumpZ = 0; h.jumpScale = 1;
          h.justCaptured = 0.28;
          h.clashCooldown = Math.max(h.clashCooldown, 0.5);
          pads.splice(i, 1);
          padRespawnTimer = 3.4;
          checkWin(h);
        }
      }
    }

    for (let i = clashes.length - 1; i >= 0; i--) {
      const c = clashes[i];
      c.timer -= dt;
      c.tickTimer -= dt;
      if (c.tickTimer <= 0) {
        c.tickTimer = 0.1;
        spawnBurst(c.mx, c.my, '#facc15', 3);
        if (!c.a.isBot || !c.b.isBot) playTone(360 + Math.random() * 240, 0.05, 'square', 0.05);
      }
      const jitter = Math.sin(performance.now() * 0.08) * 5;
      c.a.x = c.mx - 10 + jitter; c.a.y = c.my;
      c.b.x = c.mx + 10 - jitter; c.b.y = c.my;
      if (c.timer <= 0) {
        clashes.splice(i, 1);
        c.winner.clashRef = null;
        c.loser.clashRef = null;
        c.winner.clashCooldown = 0.9;
        if (c.homeTurf && !c.winner.isBot) addFloat(c.mx, c.my - 42, '내 땅 승리!', '#22c55e');
        say(c.winner);
        killEntity(c.loser, c.winner);
      }
    }

    for (let i = expansions.length - 1; i >= 0; i--) {
      const exp = expansions[i];
      const e = exp.owner;
      if (!e.alive) { expansions.splice(i, 1); continue; }
      exp.elapsed += dt;
      const t = exp.elapsed;
      let targetStage = 1;
      let targetR = exp.maxR * 0.42;
      let localProg = Math.min(1, t / 0.24);
      let hop = Math.sin(localProg * Math.PI) * 30;
      if (t >= 0.72) {
        targetStage = 3; targetR = exp.maxR;
        localProg = Math.min(1, (t - 0.72) / 0.28);
        hop = Math.sin(localProg * Math.PI) * 62;
      } else if (t >= 0.36) {
        targetStage = 2; targetR = exp.maxR * 0.72;
        localProg = Math.min(1, (t - 0.36) / 0.24);
        hop = Math.sin(localProg * Math.PI) * 44;
      }
      if (targetStage > exp.stage) {
        exp.stage = targetStage;
        const prevR = exp.curR;
        exp.curR = targetR;
        stampDisc(exp.x, exp.y, exp.curR, e.id);
        shockwaves.push({ x: exp.x, y: exp.y, r: Math.max(8, prevR), maxR: exp.curR + 28, color: targetStage === 3 ? '#facc15' : e.palette.light, life: 0.32, maxLife: 0.32, lineWidth: targetStage === 3 ? 12 : 8 });
        spawnBurst(exp.x, exp.y, targetStage === 3 ? '#facc15' : e.palette.main, targetStage === 3 ? 26 : 12);
        netEvents.push({ k: 'b', x: Math.round(exp.x), y: Math.round(exp.y), st: targetStage, c: targetStage === 3 ? '#facc15' : e.palette.main });
        if (!e.isBot) {
          shakeTime = targetStage === 3 ? 0.28 : 0.14;
          shakeMag = targetStage === 3 ? 10 : 5;
          const freqs = [0, 260, 380, 560];
          playTone(freqs[targetStage], targetStage === 3 ? 0.22 : 0.13, 'triangle', 0.11, 140);
          addFloat(exp.x, exp.y - 46 - targetStage * 6, targetStage === 3 ? '퉁!!' : '퉁!', '#f59e0b');
        }
      }
      e.jumpZ = hop;
      e.jumpScale = 1 + (hop / 130);
      for (const other of entities) {
        if (!other.alive || other.id === e.id || isSameTeam(other, e)) continue;
        if (Math.hypot(other.x - exp.x, other.y - exp.y) <= exp.curR) killEntity(other, e);
      }
      if (t >= EXPAND_DUR) {
        expansions.splice(i, 1);
        e.expandingRef = null;
        e.jumpZ = 0; e.jumpScale = 1;
        e.justCaptured = 0.28;
        recountAll();
        const gainedPct = ((e.cells - exp.prevCells) / totalPlayableCells) * 100;
        if (!e.isBot && gainedPct >= 0.5) addFloat(exp.x, exp.y - 40, `+${gainedPct.toFixed(1)}%`, e.palette.main);
        checkWin(e);
      }
    }

    for (const e of entities) {
      if (!e.alive) {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0 && (e.isBot || mode === 'title' || isTeamMode())) {
          // 팀전: 반드시 아군 땅 안에서만 부활 (적 땅/중립 땅 금지)
          // 싱글 봇: 중립 빈 땅에서만 부활 (플레이어/다른 봇 땅 금지). 싱글 사람은 죽으면 끝이라 여기 오지 않는다
          if (isTeamMode() && mode === 'playing') spawnEntity(e, findTeamSpawnPoint(e));
          else spawnEntity(e, null);
        }
        continue;
      }

      if (e.justCaptured > 0) e.justCaptured = Math.max(0, e.justCaptured - dt);
      if (e.clashCooldown > 0) e.clashCooldown = Math.max(0, e.clashCooldown - dt);

      if (e.clashRef || e.holdingPad || e.expandingRef) { e.wallBoost = 0; continue; }

      if (e.controlType === 'bot') {
        updateAI(e, dt);
      } else if (e.controlType === 'remote') {
        const a = net.remoteAngles[e.cid];
        if (a != null) e.targetAngle = a;
      } else if (e.controlType === 'p1') {
        const kb = getKeyboardAngleP1();
        if (kb !== null) inputAngle1 = kb;
        if (inputAngle1 !== null) e.targetAngle = inputAngle1;
      } else if (e.controlType === 'p2') {
        const kb = getKeyboardAngleP2();
        if (kb !== null) inputAngle2 = kb;
        if (inputAngle2 !== null) e.targetAngle = inputAngle2;
      }

      const diff = wrapAngle(e.targetAngle - e.angle);
      const maxTurn = e.turnSpeed * dt;
      if (Math.abs(diff) <= maxTurn) e.angle = e.targetAngle;
      else e.angle += Math.sign(diff) * maxTurn;

      const curDist = Math.hypot(e.x, e.y);
      const onWall = curDist >= WORLD_R - WALL_BOOST_BAND;
      if (onWall) {
        // 반지름 방향 단위벡터 r과 탄젠트 단위벡터 t로만 계산한다.
        // (기존: 각도 차이 1.1rad 기준으로 방향을 뒤집어,
        //  조이스틱이 원을 따라 조금 늦게 돌면 벽에서 반대로 역회전했다)
        const rx = e.x / (curDist || 1), ry = e.y / (curDist || 1);
        const t1x = -ry, t1y = rx; // dir=+1 탄젠트
        const wantX = Math.cos(e.targetAngle), wantY = Math.sin(e.targetAngle);
        const pullingInward = (wantX * -rx + wantY * -ry) > 0.45;
        if (!pullingInward) {
          if (!e.wallBoostDir) {
            // 진입 시: 조이스틱이 원하는 방향과 더 잘 맞는 탄젠트로 방향을 고정한다.
            // 벽에 거의 수직으로 부딪혔을 때는 방향이 분명해질 때까지 레일을 잠그지 않는다.
            const wdot = wantX * t1x + wantY * t1y;
            const hdot = Math.cos(e.angle) * t1x + Math.sin(e.angle) * t1y;
            const useDot = Math.abs(wdot) > 0.2 ? wdot : (Math.abs(hdot) > 0.2 ? hdot : 0);
            if (useDot !== 0) e.wallBoostDir = useDot > 0 ? 1 : -1;
            e.wallFlipHold = 0;
          }
          if (e.wallBoostDir) {
            const dir = e.wallBoostDir;
            const tcx = t1x * dir, tcy = t1y * dir; // 지금 레일 진행 방향
            const dotWant = wantX * tcx + wantY * tcy;
            if (dotWant < -0.86) {
              // 반대 방향을 '확실하게' 계속 밀 때만 반전 (순간적인 조이스틱 지연으로는 안 뒤집힌다)
              e.wallFlipHold += dt;
              if (e.wallFlipHold >= 0.34) {
                e.wallBoostDir = -dir;
                e.wallFlipHold = 0;
              }
            } else {
              e.wallFlipHold = Math.max(0, e.wallFlipHold - dt * 2.5);
            }
            const bestX = t1x * e.wallBoostDir, bestY = t1y * e.wallBoostDir;
            e.angle += wrapAngle(Math.atan2(bestY, bestX) - e.angle) * Math.min(1, dt * 10);
          }
        } else {
          e.wallBoostDir = 0;
          e.wallFlipHold = 0;
        }
        e.wallBoost = Math.min(1, e.wallBoost + dt * 12);
        if (!e.wasBoosting && !e.isBot) playTone(680, 0.1, 'sine', 0.06, 280);
        e.wasBoosting = true;
        e.boostTrailTick -= dt;
        if (e.boostTrailTick <= 0) {
          e.boostTrailTick = 0.055;
          particles.push({
            x: e.x - Math.cos(e.angle) * 16,
            y: e.y - Math.sin(e.angle) * 16,
            vx: -Math.cos(e.angle) * 70 + (Math.random() - 0.5) * 24,
            vy: -Math.sin(e.angle) * 70 + (Math.random() - 0.5) * 24,
            size: 3 + Math.random() * 2.4,
            color: '#7dd3fc',
            life: 0.24, maxLife: 0.24, rot: e.angle, vrot: 0,
          });
        }
      } else {
        e.wallBoost = Math.max(0, e.wallBoost - dt * 0.42);
        e.wasBoosting = false;
        e.wallBoostDir = 0;
      }

      const boostMult = 1 + e.wallBoost * (e.isBot ? WALL_BOOST_BOT : WALL_BOOST_PLAYER);
      const spd = e.baseSpeed * boostMult * (hasSoloBuff(e, 'speed') ? 1.45 : 1);
      const nx = e.x + Math.cos(e.angle) * spd * dt;
      const ny = e.y + Math.sin(e.angle) * spd * dt;
      const d = Math.hypot(nx, ny);
      if (d > WORLD_R - 14) {
        const ang = Math.atan2(ny, nx);
        e.x = Math.cos(ang) * (WORLD_R - 14);
        e.y = Math.sin(ang) * (WORLD_R - 14);
      } else { e.x = nx; e.y = ny; }

      for (const pad of pads) {
        if (!pad.holder && pad.cooldown <= 0 && Math.hypot(e.x - pad.x, e.y - pad.y) < PAD_RADIUS + 10) {
          pad.holder = e;
          pad.timer = 0;
          pad.stage = 0;
          pad.curR = 0;
          e.holdingPad = pad;
          e.padLastTick = 4;
          e.x = pad.x; e.y = pad.y;
          if (!e.isBot) addFloat(pad.x, pad.y - 54, '영역 전개!', '#f59e0b');
          netEvents.push({ k: 'cap', x: Math.round(pad.x), y: Math.round(pad.y), tx: '영역 전개!', c: '#f59e0b' });
          say(e);
          break;
        }
      }

      if (e.capturedFaces.length > 0) {
        let prevX = e.x, prevY = e.y;
        for (let k = 0; k < e.capturedFaces.length; k++) {
          const tf = e.capturedFaces[k];
          const spacing = k === 0 ? 44 : 36;
          const dx = tf.x - prevX, dy = tf.y - prevY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.001) {
            const targetX = prevX + (dx / dist) * spacing;
            const targetY = prevY + (dy / dist) * spacing;
            const follow = Math.min(1, dt * 15);
            tf.x += (targetX - tf.x) * follow;
            tf.y += (targetY - tf.y) * follow;
          }
          prevX = tf.x; prevY = tf.y;
        }
      }

      const here = getOwnerAt(e.x, e.y);
      const atHome = here === e.id || (isTeamMode() && isTeamTerritory(e, here));
      if (atHome) {
        if (e.outside && e.trail.length > 2) {
          if (e.wallBoost > 0.12) e.wallBoost = Math.min(1, e.wallBoost + 0.45);
          captureLoop(e);
        } else {
          e.outside = false;
          e.trail.length = 0;
        }
      } else {
        if (!e.outside) {
          e.outside = true;
          e.trail.length = 0;
          e.trail.push({ x: e.x, y: e.y });
        } else {
          const last = e.trail[e.trail.length - 1];
          if (!last || Math.hypot(e.x - last.x, e.y - last.y) >= 8) e.trail.push({ x: e.x, y: e.y });
        }
      }
    }

    checkCollisions();
    updateFx(dt);

    const me = entityById.get(gameMode === 'online' ? net.myEid : 1);
    const p1 = me || entityById.get(1);
    const p2 = entityById.get(2);
    if (mode === 'title') {
      cam1.x += (Math.sin(performance.now() * 0.00025) * 160 - cam1.x) * 0.03;
      cam1.y += (Math.cos(performance.now() * 0.00022) * 140 - cam1.y) * 0.03;
      cam1.zoom += (0.76 - cam1.zoom) * 0.04;
    } else {
      if (p1 && p1.alive) {
        cam1.x += (p1.x - cam1.x) * Math.min(1, dt * 7);
        cam1.y += (p1.y - cam1.y) * Math.min(1, dt * 7);
        const z1 = gameMode === 'pvp'
          ? Math.max(0.54, 0.92 - Math.min(0.32, p1.pct * 0.006))
          : Math.max(0.56, 1.04 - Math.min(0.45, p1.pct * 0.0085));
        cam1.zoom += (z1 - cam1.zoom) * Math.min(1, dt * 2.5);
      }
      if (gameMode === 'pvp' && p2 && p2.alive) {
        cam2.x += (p2.x - cam2.x) * Math.min(1, dt * 7);
        cam2.y += (p2.y - cam2.y) * Math.min(1, dt * 7);
        const z2 = Math.max(0.54, 0.92 - Math.min(0.32, p2.pct * 0.006));
        cam2.zoom += (z2 - cam2.zoom) * Math.min(1, dt * 2.5);
      }
    }

    if (gameMode === 'online' && net.role === 'host' && mode === 'playing') {
      net.matchTime += dt;
    }
    if (isTeamMode() && mode === 'playing' && net.role !== 'guest') {
      teamTimeLeft = Math.max(0, teamTimeLeft - dt);
      if (teamTimeLeft <= 0 && !teamEnding) {
        const [b, r] = teamPcts();
        endTeamMatch(b >= r ? 'blue' : 'red');
      }
    }
  }

  function updateFx(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.93; p.vy *= 0.93;
      p.rot += p.vrot * dt;
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) { shockwaves.splice(i, 1); continue; }
      const prog = 1 - s.life / s.maxLife;
      s.r = 12 + (s.maxR - 12) * (1 - Math.pow(1 - prog, 3));
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) floats.splice(i, 1);
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    for (const e of entities) {
      if (e.bubble) {
        e.bubble.t -= dt;
        if (e.bubble.t <= 0) e.bubble = null;
      }
    }
  }

  // ---- Drawing ----
  function drawToken(e, isLeader, scale) {
    const r = 24 * scale * (e.jumpScale || 1);
    const h = 10 * scale;
    const jz = e.jumpZ || 0;
    const stretch = e.wallBoost > 0.1 ? 1 + e.wallBoost * 0.12 : 1;
    // 진행 방향에 따라 미세하게 기우는 3D 토이 느낌
    const lean = Math.cos(e.angle) * 0.05;

    ctx.save();
    ctx.translate(e.x, e.y);

    const shScale = Math.max(0.5, 1 - jz / 120);
    ctx.fillStyle = `rgba(15, 23, 42, ${0.24 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(0, 8 * scale, r * 1.05 * shScale, r * 0.72 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -jz);

    ctx.save();
    ctx.rotate(e.angle);
    ctx.fillStyle = e.wallBoost > 0.2 ? '#38bdf8' : e.palette.side;
    ctx.beginPath();
    ctx.moveTo(r + 10 * scale, 0);
    ctx.lineTo(r - 2 * scale, -7 * scale);
    ctx.lineTo(r - 2 * scale, 7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.scale(stretch * (1 + lean), (1 - lean) / Math.sqrt(stretch));

    ctx.fillStyle = e.palette.side;
    ctx.beginPath();
    ctx.arc(0, h * 0.55, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = e.palette.main;
    ctx.beginPath();
    ctx.arc(0, -h * 0.25, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -h * 0.25, r - 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();

    const img = faceImgs[e.faceId];
    const ir = r - 4.2 * scale;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, ir, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, -ir, -h * 0.25 - ir, ir * 2, ir * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = e.palette.light;
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, ir, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D 광택: 얼굴 위에 유리알 같은 하이라이트와 아래쪽 염미를 살짝 입힌다
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -h * 0.25, ir, 0, Math.PI * 2);
    ctx.clip();
    const gloss = ctx.createLinearGradient(0, -h * 0.25 - ir, 0, -h * 0.25 + ir);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    gloss.addColorStop(0.42, 'rgba(255, 255, 255, 0.05)');
    gloss.addColorStop(0.75, 'rgba(15, 23, 42, 0.05)');
    gloss.addColorStop(1, 'rgba(15, 23, 42, 0.16)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-ir, -h * 0.25 - ir, ir * 2, ir * 2);
    ctx.beginPath();
    ctx.ellipse(-ir * 0.34, -h * 0.25 - ir * 0.46, ir * 0.44, ir * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.fill();
    ctx.restore();

    if (e.wallBoost > 0.15) {
      ctx.strokeStyle = `rgba(56, 189, 248, ${e.wallBoost * 0.9})`;
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, r + 3 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 싱글 뽑기 버프 아우라
    if (hasSoloBuff(e, 'invincible')) {
      const pl = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
      ctx.save();
      ctx.strokeStyle = `rgba(147, 197, 253, ${0.75})`;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, r + (7 + pl * 3) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(239, 246, 255, ${0.4 + pl * 0.4})`;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, r + (13 + pl * 4) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (hasSoloBuff(e, 'speed')) {
      const pl = 0.5 + 0.5 * Math.sin(performance.now() * 0.02);
      ctx.save();
      ctx.strokeStyle = `rgba(253, 186, 116, ${0.65 + pl * 0.3})`;
      ctx.lineWidth = 3 * scale;
      ctx.setLineDash([9 * scale, 6 * scale]);
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, r + (8 + pl * 2) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (hasSoloBuff(e, 'territory')) {
      const pl = 0.5 + 0.5 * Math.sin(performance.now() * 0.016);
      ctx.save();
      ctx.strokeStyle = `rgba(244, 114, 182, ${0.6 + pl * 0.35})`;
      ctx.lineWidth = 3.5 * scale;
      ctx.setLineDash([5 * scale, 5 * scale]);
      ctx.beginPath();
      ctx.arc(0, -h * 0.25, r + (8 + pl * 3) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    if (isLeader) {
      ctx.save();
      ctx.translate(e.x, e.y - jz - r - 12 * scale);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9, 5); ctx.lineTo(-11, -5); ctx.lineTo(-4, 0); ctx.lineTo(0, -8);
      ctx.lineTo(4, 0); ctx.lineTo(11, -5); ctx.lineTo(9, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWorld(cam, vpX, vpY, vpW, vpH) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(vpX, vpY, vpW, vpH);
    ctx.clip();

    const bgGrad = ctx.createRadialGradient(vpX + vpW / 2, vpY + vpH / 2, 40, vpX + vpW / 2, vpY + vpH / 2, Math.max(vpW, vpH) * 0.72);
    bgGrad.addColorStop(0, '#e8eff7');
    bgGrad.addColorStop(1, '#cfdbe8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(vpX, vpY, vpW, vpH);

    let sx = 0, sy = 0;
    if (shakeTime > 0) {
      sx = (Math.random() - 0.5) * shakeMag * 2;
      sy = (Math.random() - 0.5) * shakeMag * 2;
    }

    const baseScale = Math.min(vpW, vpH) / (gameMode === 'pvp' && mode === 'playing' ? 440 : 560);
    const scale = baseScale * cam.zoom;

    ctx.translate(vpX + vpW / 2 + sx, vpY + vpH / 2 + sy);
    ctx.scale(scale, scale);
    ctx.translate(-cam.x, -cam.y);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath(); ctx.arc(0, 28, WORLD_R + 14, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#c4d0de';
    ctx.beginPath(); ctx.arc(0, 14, WORLD_R + 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(0, 0, WORLD_R + 4, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, WORLD_R, 0, Math.PI * 2); ctx.clip();

    ctx.strokeStyle = '#e6edf5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -WORLD_R; x <= WORLD_R; x += 48) { ctx.moveTo(x, -WORLD_R); ctx.lineTo(x, WORLD_R); }
    for (let y = -WORLD_R; y <= WORLD_R; y += 48) { ctx.moveTo(-WORLD_R, y); ctx.lineTo(WORLD_R, y); }
    ctx.stroke();

    // 청결한 벽 경계만: 가속은 보이지 않게 동작하고, 벽 주변 영역 밴드는 그리지 않는다
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sideCanvas, -V_HALF, -V_HALF + 7, WORLD_SIZE, WORLD_SIZE);
    for (const e of entities) {
      if (e.vCanvas) ctx.drawImage(e.vCanvas, -V_HALF, -V_HALF, WORLD_SIZE, WORLD_SIZE);
    }
    // 영토 가시 버프: 내 영토가 은은하게 맥놀이 치며 빛난다
    if (gameMode === 'solo' && mode === 'playing') {
      const meT = entityById.get(1);
      if (meT && meT.vCanvas && hasSoloBuff(meT, 'territory')) {
        const pl = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.08 + pl * 0.14;
        ctx.drawImage(meT.vCanvas, -V_HALF, -V_HALF, WORLD_SIZE, WORLD_SIZE);
        ctx.globalAlpha = 0.28 + pl * 0.22;
        ctx.drawImage(meT.vCanvas, -V_HALF - 5, -V_HALF - 5, WORLD_SIZE + 10, WORLD_SIZE + 10);
        ctx.restore();
      }
    }
    ctx.restore();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, WORLD_R + 2, 0, Math.PI * 2); ctx.stroke();

    for (const pad of pads) {
      const p = 0.5 + 0.5 * Math.sin(pad.pulse || 0);
      ctx.save();
      ctx.fillStyle = pad.holder ? 'rgba(250, 204, 21, 0.28)' : 'rgba(245, 158, 11, 0.22)';
      ctx.beginPath(); ctx.arc(pad.x, pad.y + 4, PAD_RADIUS + 8 + p * 3, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath(); ctx.arc(pad.x, pad.y + 6, PAD_RADIUS + 1, 0, Math.PI * 2); ctx.fill();

      const pressY = pad.holder ? 1 : -3 - p * 1.4;
      ctx.fillStyle = pad.holder ? pad.holder.palette.side : '#d97706';
      ctx.beginPath(); ctx.arc(pad.x, pad.y + (pad.holder ? 3 : 1), PAD_RADIUS + 1.5, 0, Math.PI * 2); ctx.fill();

      const grad = ctx.createLinearGradient(pad.x - PAD_RADIUS, pad.y + pressY - PAD_RADIUS, pad.x + PAD_RADIUS, pad.y + pressY + PAD_RADIUS);
      if (pad.holder) {
        grad.addColorStop(0, pad.holder.palette.light);
        grad.addColorStop(1, pad.holder.palette.main);
      } else {
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(0.5, '#fb923c');
        grad.addColorStop(1, '#f43f5e');
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(pad.x, pad.y + pressY, PAD_RADIUS, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pad.x, pad.y + pressY, PAD_RADIUS - 3, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath(); ctx.ellipse(pad.x, pad.y + pressY - PAD_RADIUS * 0.42, PAD_RADIUS * 0.56, PAD_RADIUS * 0.24, 0, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let d = 0; d < 4; d++) {
        const a = d * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(pad.x + Math.cos(a) * 4, pad.y + pressY + Math.sin(a) * 4);
        ctx.lineTo(pad.x + Math.cos(a) * 10, pad.y + pressY + Math.sin(a) * 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(pad.x, pad.y + pressY, 2.5, 0, Math.PI * 2); ctx.fill();

      if (pad.holder) {
        const frac = Math.min(1, pad.timer / PAD_HOLD_SEC);
        if (pad.curR > 0) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(pad.x, pad.y, pad.curR, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(pad.x, pad.y, PAD_RADIUS + 12, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(pad.x, pad.y, PAD_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const e of entities) {
      if (!e.alive || !e.outside || e.trail.length < 1) continue;
      ctx.strokeStyle = e.palette.side;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(e.trail[0].x, e.trail[0].y + 4);
      for (let i = 1; i < e.trail.length; i++) ctx.lineTo(e.trail[i].x, e.trail[i].y + 4);
      ctx.lineTo(e.x, e.y + 4);
      ctx.stroke();

      ctx.strokeStyle = e.palette.trail;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(e.trail[0].x, e.trail[0].y);
      for (let i = 1; i < e.trail.length; i++) ctx.lineTo(e.trail[i].x, e.trail[i].y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }

    for (const exp of expansions) {
      if (!exp.owner) continue;
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(exp.x, exp.y, exp.curR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(exp.x, exp.y, Math.max(2, exp.curR - 6), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (const s of shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * alpha;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    const aliveList = entities.filter(e => e.alive).sort((a, b) => a.y - b.y);
    for (const e of aliveList) {
      if (e.capturedFaces.length > 0) {
        for (let k = e.capturedFaces.length - 1; k >= 0; k--) {
          const tf = e.capturedFaces[k];
          const tr = 17.5;
          ctx.save();
          ctx.translate(tf.x, tf.y);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
          ctx.beginPath(); ctx.arc(0, 5, tr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = tf.color;
          ctx.beginPath(); ctx.arc(0, 0, tr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(0, 0, tr - 2.4, 0, Math.PI * 2); ctx.fill();
          const tImg = faceImgs[tf.faceId];
          if (tImg && tImg.complete && tImg.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, tr - 3.8, 0, Math.PI * 2); ctx.clip();
            ctx.drawImage(tImg, -(tr - 3.8), -(tr - 3.8), (tr - 3.8) * 2, (tr - 3.8) * 2);
            ctx.restore();
          }
          ctx.restore();
        }
      }
      const pop = e.justCaptured > 0 ? 1 + Math.sin(e.justCaptured * Math.PI * 4) * 0.14 : 1;
      drawToken(e, e.id === leaderId, pop);

      if (e.name) {
        ctx.font = '700 13px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillText(e.name, e.x, e.y + 40);
      }
    }

    for (const c of clashes) {
      if (!c.mx && !c.my) continue;
      const pulse = 1 + Math.sin(performance.now() * 0.05) * 0.18;
      ctx.save();
      ctx.translate(c.mx, c.my);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '900 22px Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', 0, -28);
      ctx.restore();
    }

    // 공격 말풍선 대사 (캐릭터 위 둥근 말풍선)
    for (const e of aliveList) {
      if (!e.bubble) continue;
      const b = e.bubble;
      const elapsed = b.max - b.t;
      // 팝인 0.18s, 유지, 마지막 0.4s 페이드아웃
      let alpha = 1;
      if (b.t < 0.4) alpha = Math.max(0, b.t / 0.4);
      const pop = elapsed < 0.18 ? 0.6 + 0.4 * (elapsed / 0.18) + Math.sin((elapsed / 0.18) * Math.PI) * 0.12 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      const bx = e.x;
      const by = e.y - 58 - (e.jumpZ || 0) - 40;
      ctx.font = '900 17px Pretendard, "Noto Sans KR", sans-serif';
      const tw = ctx.measureText(b.text).width;
      const bw = tw + 26;
      const bh = 32;
      ctx.translate(bx, by + bh);
      ctx.scale(pop, pop);
      ctx.translate(-bx, -(by + bh));
      // 그림자
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx - bw / 2, by + 4, bw, bh, 14);
      else ctx.rect(bx - bw / 2, by + 4, bw, bh);
      ctx.fill();
      // 말풍선 꼬리
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + bh - 1);
      ctx.lineTo(bx, by + bh + 11);
      ctx.lineTo(bx + 8, by + bh - 1);
      ctx.closePath();
      ctx.fill();
      // 말풍선 본체
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx - bw / 2, by, bw, bh, 14);
      else ctx.rect(bx - bw / 2, by, bw, bh);
      ctx.fill();
      ctx.strokeStyle = e.palette.main;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // 글자
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, bx, by + bh / 2 + 1);
      ctx.restore();
    }

    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }

    for (const f of floats) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px "Barlow Condensed", Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
    }
    if (sideDirty) rebuildSideCanvas();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (gameMode === 'pvp' && mode === 'playing') {
      const halfH = vh / 2;
      drawWorld(cam2, 0, 0, vw, halfH);
      drawWorld(cam1, 0, halfH, vw, halfH);
    } else {
      drawWorld(cam1, 0, 0, vw, vh);
    }
  }

  function teamPcts() {
    let blue = 0, red = 0;
    for (const e of entities) {
      if (e.team === 'blue') blue += e.pct;
      else if (e.team === 'red') red += e.pct;
    }
    return [blue, red];
  }

  function updateLeaderboard(force = false) {
    const now = performance.now();
    if (!force && now - lastLeaderboardUpdate < 180) return;
    lastLeaderboardUpdate = now;

    if (gameMode === 'online') {
      const me = entityById.get(net.myEid);
      if (me) {
        hudDot.style.background = me.palette.main;
        hudPct.textContent = `${(me.pct || 0).toFixed(1)}%`;
        hudKills.textContent = `${me.kills || 0}`;
        hudBoost.classList.toggle('on', me.wallBoost > 0.2);
      }
      teamBluePct.textContent = `${(net.teamPct[0] || 0).toFixed(1)}%`;
      teamRedPct.textContent = `${(net.teamPct[1] || 0).toFixed(1)}%`;
    } else if (gameMode === 'pvp') {
      const p1 = entityById.get(1);
      const p2 = entityById.get(2);
      let bluePct = 0, redPct = 0, blueKills = 0, redKills = 0;
      for (const e of entities) {
        if (e.team === 'blue') { bluePct += e.pct; blueKills += e.kills; }
        if (e.team === 'red') { redPct += e.pct; redKills += e.kills; }
      }
      hudPct.textContent = `${bluePct.toFixed(1)}%`;
      hudKills.textContent = `${blueKills}`;
      if (p1) hudBoost.classList.toggle('on', p1.wallBoost > 0.2);
      hudPct2.textContent = `${redPct.toFixed(1)}%`;
      hudKills2.textContent = `${redKills}`;
      if (p2) hudBoost2.classList.toggle('on', p2.wallBoost > 0.2);
    } else {
      const p1 = entityById.get(1);
      if (p1) {
        hudPct.textContent = `${p1.pct.toFixed(1)}%`;
        hudKills.textContent = `${p1.kills}`;
        hudBoost.classList.toggle('on', p1.wallBoost > 0.2);
      }
    }

    // 팀전 공통: 상단 타이머 + 부활 카운트다운 배지
    if (isTeamMode() && mode === 'playing') {
      const t = Math.max(0, teamTimeLeft);
      const mm = Math.floor(t / 60);
      const ss = Math.floor(t % 60);
      teamTimerEl.textContent = `${mm}:${ss < 10 ? '0' + ss : ss}`;
      teamTimerEl.classList.toggle('warn', t <= 10);
      const badge = (team, el) => {
        const dead = entities.filter(e => e.team === team && !e.alive && e.respawnTimer > 0);
        const alive = entities.some(e => e.team === team && e.alive);
        if (dead.length > 0 && alive) {
          const minR = Math.min(...dead.map(e => e.respawnTimer));
          const n = Math.max(1, Math.ceil(minR));
          el.textContent = `⏱ 부활 ${n}초` + (dead.length > 1 ? ` (${dead.length}명)` : '');
          el.classList.add('on');
        } else {
          el.classList.remove('on');
        }
      };
      badge('blue', respawnBlueEl);
      badge('red', respawnRedEl);
    }

    if (gameMode !== 'pvp') {
      const myId = gameMode === 'online' ? net.myEid : 1;
      const sorted = entities.slice().filter(e => e.alive).sort((a, b) => b.pct - a.pct).slice(0, 6);
      const topPct = Math.max(10, sorted[0] ? sorted[0].pct : 10);
      boardEl.innerHTML = '';
      for (let i = 0; i < sorted.length; i++) {
        const e = sorted[i];
        const row = document.createElement('div');
        row.className = 'board-row' + (e.id === myId ? ' me' : '');
        const fill = document.createElement('div');
        fill.className = 'board-fill';
        fill.style.background = e.palette.main;
        fill.style.width = `${Math.max(8, (e.pct / topPct) * 100)}%`;
        const name = document.createElement('span');
        name.className = 'bname';
        name.textContent = `${i === 0 ? '👑 ' : ''}${e.name}`;
        const pct = document.createElement('span');
        pct.textContent = `${e.pct.toFixed(1)}%`;
        row.appendChild(fill);
        row.appendChild(name);
        row.appendChild(pct);
        boardEl.appendChild(row);
      }
    }
  }

  function drawMinimap() {
    const now = performance.now();
    if (now - lastMinimapUpdate < 160) return;
    lastMinimapUpdate = now;
    const w = miniCanvas.width, h = miniCanvas.height;
    miniCtx.clearRect(0, 0, w, h);
    miniCtx.save();
    miniCtx.beginPath();
    miniCtx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    miniCtx.clip();
    miniCtx.fillStyle = '#f1f5f9';
    miniCtx.fillRect(0, 0, w, h);
    for (const e of entities) {
      if (e.vCanvas) miniCtx.drawImage(e.vCanvas, 0, 0, w, h);
    }
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
    for (const pad of pads) {
      const mx = (pad.x / (WORLD_R * 2) + 0.5) * w;
      const my = (pad.y / (WORLD_R * 2) + 0.5) * h;
      miniCtx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      miniCtx.beginPath(); miniCtx.arc(mx, my, 7 + pulse * 3, 0, Math.PI * 2); miniCtx.fill();
      miniCtx.fillStyle = '#f59e0b';
      miniCtx.beginPath(); miniCtx.arc(mx, my, 4.5, 0, Math.PI * 2); miniCtx.fill();
      miniCtx.fillStyle = '#fde047';
      miniCtx.beginPath(); miniCtx.arc(mx, my, 2, 0, Math.PI * 2); miniCtx.fill();
    }
    const myId = gameMode === 'online' ? net.myEid : 1;
    const me = entityById.get(myId);
    // 상대/팀원 표시
    for (const e of entities) {
      if (!e.alive || e.id === myId) continue;
      const mx = (e.x / (WORLD_R * 2) + 0.5) * w;
      const my = (e.y / (WORLD_R * 2) + 0.5) * h;
      const mate = me && isSameTeam(me, e);
      miniCtx.fillStyle = '#ffffff';
      miniCtx.beginPath(); miniCtx.arc(mx, my, mate ? 5.2 : 4.6, 0, Math.PI * 2); miniCtx.fill();
      miniCtx.fillStyle = e.palette.main;
      miniCtx.beginPath(); miniCtx.arc(mx, my, mate ? 3.8 : 3.2, 0, Math.PI * 2); miniCtx.fill();
    }
    // 내 위치: 큰 흰 점 + 팀/내 색 굵은 링
    if (me && me.alive) {
      const mx = (me.x / (WORLD_R * 2) + 0.5) * w;
      const my = (me.y / (WORLD_R * 2) + 0.5) * h;
      miniCtx.fillStyle = '#0f172a';
      miniCtx.beginPath(); miniCtx.arc(mx, my, 8.5, 0, Math.PI * 2); miniCtx.fill();
      miniCtx.fillStyle = me.palette.main;
      miniCtx.beginPath(); miniCtx.arc(mx, my, 7, 0, Math.PI * 2); miniCtx.fill();
      miniCtx.fillStyle = '#ffffff';
      miniCtx.beginPath(); miniCtx.arc(mx, my, 4.2, 0, Math.PI * 2); miniCtx.fill();
    }
    miniCtx.restore();
  }

  // =========================================================================
  //  REALTIME MULTIPLAYER (host-authoritative)
  // =========================================================================
  const net = {
    room: null,
    code: '',
    role: null,            // 'host' | 'guest'
    status: 'idle',
    members: [],
    myTeam: 'blue',
    teamSize: 2, // 온라인 방 팀 인원: 1=1대1, 2=2대2(기본), 3=3대3
    myEid: 0,
    roster: null,
    remoteAngles: {},
    teamPct: [0, 0],
    matchTime: 0,
    ending: false,
    joinCheckTimer: null,
    sawHost: false,
    lastStateAt: 0,
  };
  let netEvents = [];

  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function randomCode(n = 6) {
    let s = '';
    try {
      const buf = new Uint8Array(n);
      crypto.getRandomValues(buf);
      for (let i = 0; i < n; i++) s += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
    } catch {
      for (let i = 0; i < n; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    return s;
  }
  function normalizeCode(s) {
    return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }
  function normalizeId(s) {
    return (s || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
  }
  function isValidId(v) {
    return /^[a-z0-9_]{3,16}$/.test(v);
  }

  let myCid = storage.get('dio_cid', '');
  if (!myCid || myCid.length < 6) { myCid = 'c' + randomCode(9).toLowerCase(); storage.set('dio_cid', myCid); }
  let myCode = storage.get('dio_player_id', '');
  let hasPlayerId = isValidId(myCode);
  if (!hasPlayerId) myCode = '';

  function myNickname() {
    const typed = (nameInput.value || '').trim().slice(0, 10);
    if (typed) return typed;
    if (myCode) return myCode.slice(0, 10);
    const s = getSkinDef(selectedSkinId);
    return (s.id === 'photo') ? '나' : s.label;
  }
  function myAvatarKey() {
    if (selectedSkinId === 'photo' || selectedSkinId === 'photo2') return 'photo';
    return selectedSkinId;
  }

  function publicBase() {
    const h = location.hostname;
    if (location.protocol === 'https:' && h !== 'localhost' && h !== '127.0.0.1') {
      return location.origin + location.pathname.replace(/index\.html$/, '');
    }
    return 'https://domain-io.vercel.app/';
  }
  function friendPayload(code, name) {
    return publicBase() + '#friend=' + code + (name ? '&name=' + encodeURIComponent(name) : '');
  }
  function roomPayload(code) {
    return publicBase() + '#room=' + code;
  }

  // ---- QR rendering (qrcode-generator, vendored) ----
  function drawQR(container, text) {
    container.innerHTML = '';
    if (typeof window.qrcode !== 'function') return null;
    try {
      window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
      const qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      const quiet = 4;
      const cell = Math.max(2, Math.floor(160 / (n + quiet * 2)));
      const size = (n + quiet * 2) * cell;
      const cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      const c2 = cv.getContext('2d');
      c2.fillStyle = '#ffffff';
      c2.fillRect(0, 0, size, size);
      c2.fillStyle = '#0f172a';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (qr.isDark(r, c)) c2.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
      container.appendChild(cv);
      return cv;
    } catch { return null; }
  }

  // ---- Photo thumb (~96px JPEG, <15KB) ----
  function imageToDataUrl(img, size, quality) {
    const cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    const c2 = cv.getContext('2d');
    c2.fillStyle = '#ffffff';
    c2.fillRect(0, 0, size, size);
    const s = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = ((img.naturalWidth || img.width) - s) / 2;
    const sy = ((img.naturalHeight || img.height) - s) / 2;
    c2.drawImage(img, sx, sy, s, s, 0, 0, size, size);
    return cv.toDataURL('image/jpeg', quality);
  }
  function makeThumbSync(src) {
    return new Promise(resolve => {
      if (!src) { resolve(''); return; }
      const img = new Image();
      img.onload = () => {
        let url = imageToDataUrl(img, 96, 0.6);
        if (url.length > 14000) url = imageToDataUrl(img, 84, 0.5);
        if (url.length > 14000) url = imageToDataUrl(img, 72, 0.45);
        resolve(url.length <= 15000 ? url : '');
      };
      img.onerror = () => resolve('');
      img.src = src;
    });
  }
  function myThumb() {
    if (!photoPrivate || myAvatarKey() !== 'photo' || !photoP1) return Promise.resolve('');
    if (photoThumbCache) return Promise.resolve(photoThumbCache);
    return makeThumbSync(photoP1).then(t => { photoThumbCache = t; return t; });
  }

  // ---- Friends ----
  function getFriends() {
    try { return JSON.parse(localStorage.getItem('dio_friends') || '[]'); } catch { return []; }
  }
  function saveFriends(list) {
    try { localStorage.setItem('dio_friends', JSON.stringify(list)); } catch {}
  }
  function addFriend(code, name, avatarKey) {
    code = normalizeId(code);
    if (!isValidId(code)) { showToast('아이디는 영문 소문자, 숫자, _ 3~16자예요'); return false; }
    if (code === myCode) { showToast('내 아이디예요'); return false; }
    const list = getFriends();
    if (list.some(f => f.code === code)) {
      if (name) { const f = list.find(x => x.code === code); f.name = name.slice(0, 12); if (avatarKey) f.avatarKey = avatarKey; saveFriends(list); renderFriends(); }
      showToast('이미 친구예요');
      return false;
    }
    list.unshift({ code, name: (name || '').slice(0, 12) || code, avatarKey: avatarKey || '' });
    saveFriends(list);
    renderFriends();
    showToast('친구 추가 완료!');
    return true;
  }
  function renderFriends() {
    const list = getFriends();
    const el = $('friendList');
    el.innerHTML = '';
    if (list.length === 0) {
      const d = document.createElement('div');
      d.className = 'muted-line';
      d.textContent = '아직 친구가 없어요';
      el.appendChild(d);
      return;
    }
    for (const f of list) {
      const item = document.createElement('div');
      item.className = 'friend-item';
      const av = document.createElement('div');
      av.style.cssText = 'width:30px;height:30px;border-radius:50%;overflow:hidden;background:#e0e7ff;display:flex;align-items:center;justify-content:center;font-size:15px;flex:0 0 30px;';
      if (f.avatarKey && MASCOTS.some(m => m.id === f.avatarKey)) {
        const im = document.createElement('img');
        im.src = AV.svgUrl(f.avatarKey);
        im.style.cssText = 'width:30px;height:30px;display:block;';
        av.appendChild(im);
      } else {
        av.textContent = '🙂';
      }
      const info = document.createElement('div');
      info.className = 'grow';
      info.style.cssText = 'display:flex;flex-direction:column;gap:1px;';
      const nm = document.createElement('span'); nm.className = 'fname'; nm.textContent = f.name;
      const cd = document.createElement('span'); cd.className = 'fcode'; cd.textContent = f.code;
      info.appendChild(nm); info.appendChild(cd);
      const invite = document.createElement('button');
      invite.className = 'btn green sm';
      invite.textContent = '같이 하기';
      invite.addEventListener('click', () => { closeSocial(); createRoom(); });
      const del = document.createElement('button');
      del.className = 'btn sm';
      del.textContent = '✕';
      del.addEventListener('click', () => {
        const nl = getFriends().filter(x => x.code !== f.code);
        saveFriends(nl);
        renderFriends();
      });
      item.appendChild(av); item.appendChild(info); item.appendChild(invite); item.appendChild(del);
      el.appendChild(item);
    }
  }

  // ---- Social panel ----
  function openSocial() {
    $('myCode').textContent = myCode || '------';
    drawQR($('myQrBox'), friendPayload(myCode, myNickname()));
    const chk = $('photoPrivacyChk');
    if (chk) chk.checked = !!photoPrivate;
    renderFriends();
    socialOverlay.classList.remove('hidden');
  }
  function closeSocial() { socialOverlay.classList.add('hidden'); }

  $('friendBtn').addEventListener('click', openSocial);
  $('socialCloseBtn').addEventListener('click', closeSocial);
  socialOverlay.addEventListener('click', e => { if (e.target === socialOverlay) closeSocial(); });
  const privacyChk = $('photoPrivacyChk');
  if (privacyChk) {
    privacyChk.addEventListener('change', () => {
      photoPrivate = !!privacyChk.checked;
      storage.set('dio_photo_private', photoPrivate ? '1' : '0');
      trackPresence();
      showToast(photoPrivate ? '친구에게만 내 사진이 보여요' : '내 사진을 친구에게도 안 보여요');
    });
  }

  $('addFriendBtn').addEventListener('click', async () => {
    const id = normalizeId($('friendCodeInput').value);
    if (!isValidId(id)) { showToast('아이디는 영문 소문자, 숫자, _ 3~16자예요'); return; }
    if (id === myCode) { showToast('내 아이디예요'); return; }
    const btn = $('addFriendBtn');
    btn.disabled = true;
    btn.textContent = '찾는 중...';
    const hit = await searchDirectory(id, 900);
    btn.disabled = false;
    btn.textContent = '🔍 아이디 검색';
    if (hit) {
      if (addFriend(id, hit.name || id, hit.avatarKey || '')) $('friendCodeInput').value = '';
    } else {
      if (addFriend(id, '', '')) {
        $('friendCodeInput').value = '';
        showToast('지금 접속 중인 친구가 아니어도 아이디로 저장됐어요');
      }
    }
  });
  $('friendCodeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('addFriendBtn').click(); });

  // ---- QR payload parsing ----
  function parsePayload(text) {
    if (!text) return null;
    let s = String(text).trim();
    const m = s.match(/^domainio:\/\/(friend|room)(?:\?([^#]*))?/i);
    if (m) {
      const params = new URLSearchParams(m[2] || '');
      if (m[1].toLowerCase() === 'friend') {
        const code = normalizeId(params.get('id') || params.get('code') || '');
        if (isValidId(code)) return { type: 'friend', code, name: params.get('name') || '' };
      } else {
        const code = normalizeCode(params.get('code') || params.get('room') || '');
        if (code.length === 6) return { type: 'room', code };
      }
    }
    try {
      const u = new URL(s);
      const hash = (u.hash || '').replace(/^#/, '');
      if (hash) {
        const hp = new URLSearchParams(hash);
        if (hp.get('room')) {
          const code = normalizeCode(hp.get('room'));
          if (code.length === 6) return { type: 'room', code };
        }
        if (hp.get('friend')) {
          const code = normalizeId(hp.get('friend'));
          if (isValidId(code)) return { type: 'friend', code, name: hp.get('name') || '' };
        }
      }
    } catch {}
    const raw = s.trim();
    if (/^[A-Za-z0-9_]{3,16}$/.test(raw)) {
      const id = normalizeId(raw);
      if (isValidId(id)) return { type: 'auto', code: id };
    }
    return null;
  }

  function handlePayload(p, opts = {}) {
    if (!p) { showToast('QR을 알아볼 수 없어요'); return false; }
    if (p.type === 'room' || (p.type === 'auto' && opts.preferRoom)) {
      closeSocial();
      joinRoom(p.code);
      return true;
    }
    if (p.type === 'friend' || p.type === 'auto') {
      if (addFriend(p.code, p.name || '', '')) $('friendCodeInput').value = '';
      if (p.type === 'friend' && p.code) {
        searchDirectory(p.code, 900).then(hit => {
          if (hit) { const f = getFriends().find(x => x.code === p.code); if (f) addFriend(p.code, hit.name || '', hit.avatarKey || ''); }
        });
      }
      return true;
    }
    return false;
  }

  // ---- QR Scanner (getUserMedia + jsQR) ----
  let scanStream = null, scanRaf = 0, scanActive = false, scanCtx = null, scanCanvas = null, scanMode = 'friend';
  function openScanner(mode) {
    scanMode = mode || 'friend';
    scanOverlay.classList.remove('hidden');
    $('scanText').textContent = 'QR을 사각형 안에 맞춰 주세요';
    $('scanErr').textContent = '';
    startScan();
  }
  function closeScanner() {
    scanActive = false;
    cancelAnimationFrame(scanRaf);
    if (scanStream) { try { scanStream.getTracks().forEach(t => t.stop()); } catch {} scanStream = null; }
    const v = $('scanVideo');
    try { v.pause(); v.srcObject = null; } catch {}
    scanOverlay.classList.add('hidden');
  }
  async function startScan() {
    const v = $('scanVideo');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        $('scanErr').textContent = '이 기기에서는 카메라를 열 수 없어요. 코드를 직접 입력해 주세요.';
        return;
      }
      scanStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 720 }, height: { ideal: 720 } },
      });
      v.srcObject = scanStream;
      await v.play();
      scanActive = true;
      if (!scanCanvas) { scanCanvas = document.createElement('canvas'); scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true }); }
      tickScan();
    } catch (err) {
      $('scanErr').textContent = '카메라를 열 수 없어요. 코드를 직접 입력해 주세요.';
    }
  }
  let scanLastTry = 0;
  function tickScan() {
    if (!scanActive) return;
    const now = performance.now();
    const v = $('scanVideo');
    if (now - scanLastTry > 160 && v.readyState >= 2 && v.videoWidth > 0 && typeof window.jsQR === 'function') {
      scanLastTry = now;
      const w = 360;
      const h = Math.round(w * (v.videoHeight / v.videoWidth));
      scanCanvas.width = w; scanCanvas.height = h;
      scanCtx.drawImage(v, 0, 0, w, h);
      try {
        const img = scanCtx.getImageData(0, 0, w, h);
        const code = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
        if (code && code.data) {
          const p = parsePayload(code.data);
          if (p) {
            if (scanMode === 'room') {
              if (p.type !== 'room') { $('scanErr').textContent = '친구 QR이에요. 방 QR을 스캔해 주세요'; scanRaf = requestAnimationFrame(tickScan); return; }
              scanActive = false;
              closeScanner(); closeSocial(); joinRoom(p.code); return;
            }
            scanActive = false;
            closeScanner();
            handlePayload(p);
            return;
          } else {
            $('scanErr').textContent = '이 QR은 영역전개 io 코드가 아니에요';
          }
        }
      } catch {}
    }
    scanRaf = requestAnimationFrame(tickScan);
  }
  $('scanCancelBtn').addEventListener('click', closeScanner);
  $('scanFriendBtn').addEventListener('click', () => openScanner('friend'));
  $('lobbyScanBtn').addEventListener('click', () => openScanner('room'));

  // ---- Photo pick + circular crop ----
  let cropImg = null, cropZoom = 1, cropPanX = 0, cropPanY = 0, cropSlot = 'p1';
  const cropCanvas = $('cropCanvas');
  const cropCtx = cropCanvas.getContext('2d');

  photoBtn.addEventListener('click', e => {
    if (e.target && e.target.id === 'photoClear') {
      e.stopPropagation();
      if (gameMode === 'pvp' && pvpPickTarget === 2) {
        photoP2 = ''; storage.set('dio_photo2_v1', '');
        if (selectedSkin2Id === 'photo2') { selectedSkin2Id = 'photo'; storage.set('dio_skin2', 'photo'); }
      } else {
        photoP1 = ''; AV.savePhoto(''); photoThumbCache = '';
        if (selectedSkinId === 'photo') { selectedSkinId = 'cloud'; storage.set('dio_skin', 'cloud'); }
      }
      refreshLocalPhotos();
      refreshModeUI();
      showToast('사진을 뺐어요');
      return;
    }
    cropSlot = (gameMode === 'pvp' && pvpPickTarget === 2) ? 'p2' : 'p1';
    photoFile.value = '';
    photoFile.click();
  });

  photoFile.addEventListener('change', () => {
    const file = photoFile.files && photoFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        cropImg = img; cropZoom = 1; cropPanX = 0; cropPanY = 0;
        $('cropZoom').value = '1';
        drawCrop();
        cropOverlay.classList.remove('hidden');
      };
      img.onerror = () => showToast('사진을 불러올 수 없어요');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  function drawCrop() {
    if (!cropImg) return;
    const S = 512;
    cropCtx.fillStyle = '#1e293b';
    cropCtx.fillRect(0, 0, S, S);
    const iw = cropImg.naturalWidth || cropImg.width;
    const ih = cropImg.naturalHeight || cropImg.height;
    const cover = Math.max(S / iw, S / ih);
    const sc = cover * cropZoom;
    const dw = iw * sc, dh = ih * sc;
    // clamp pan so image covers the circle
    const maxPanX = Math.max(0, (dw - S) / 2);
    const maxPanY = Math.max(0, (dh - S) / 2);
    cropPanX = Math.max(-maxPanX, Math.min(maxPanX, cropPanX));
    cropPanY = Math.max(-maxPanY, Math.min(maxPanY, cropPanY));
    cropCtx.drawImage(cropImg, S / 2 - dw / 2 + cropPanX, S / 2 - dh / 2 + cropPanY, dw, dh);
  }

  let cropDrag = null;
  const cropStage = $('cropStage');
  cropStage.addEventListener('pointerdown', e => {
    if (!cropImg) return;
    cropDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: cropPanX, py: cropPanY };
    try { cropStage.setPointerCapture(e.pointerId); } catch {}
  });
  cropStage.addEventListener('pointermove', e => {
    if (!cropDrag || e.pointerId !== cropDrag.id) return;
    const rect = cropStage.getBoundingClientRect();
    const ratio = 512 / rect.width;
    cropPanX = cropDrag.px + (e.clientX - cropDrag.x) * ratio;
    cropPanY = cropDrag.py + (e.clientY - cropDrag.y) * ratio;
    drawCrop();
  });
  function endCropDrag(e) { if (cropDrag && e.pointerId === cropDrag.id) cropDrag = null; }
  cropStage.addEventListener('pointerup', endCropDrag);
  cropStage.addEventListener('pointercancel', endCropDrag);
  $('cropZoom').addEventListener('input', e => { cropZoom = parseFloat(e.target.value) || 1; drawCrop(); });
  $('cropCancelBtn').addEventListener('click', () => { cropOverlay.classList.add('hidden'); cropImg = null; });

  $('cropOkBtn').addEventListener('click', () => {
    if (!cropImg) return;
    // 512 캔버스 내용을 256 원형 크롭으로 저장
    const out = document.createElement('canvas');
    out.width = 256; out.height = 256;
    const o = out.getContext('2d');
    o.fillStyle = '#ffffff';
    o.fillRect(0, 0, 256, 256);
    o.drawImage(cropCanvas, 0, 0, 512, 512, 0, 0, 256, 256);
    const dataUrl = out.toDataURL('image/jpeg', 0.88);
    if (cropSlot === 'p2') {
      photoP2 = dataUrl; storage.set('dio_photo2_v1', dataUrl);
      selectedSkin2Id = 'photo2'; storage.set('dio_skin2', 'photo2');
    } else {
      photoP1 = dataUrl; AV.savePhoto(dataUrl); photoThumbCache = '';
      selectedSkinId = 'photo'; storage.set('dio_skin', 'photo');
    }
    refreshLocalPhotos();
    cropOverlay.classList.add('hidden');
    cropImg = null;
    refreshModeUI();
    showToast('사진 아바타 저장 완료!');
  });

  // =========================================================================
  //  Room / lobby flow
  // =========================================================================
  function setLobbyVisible(v) { lobbyOverlay.classList.toggle('hidden', !v); }

  function buildPresenceState(thumb) {
    let avatarKey = myAvatarKey();
    let th = thumb || '';
    // 사진 비공개(기본): 친구/같은 방이 아니면 마스코트로만 보인다
    if (avatarKey === 'photo' && (!photoPrivate || !th)) { avatarKey = 'cloud'; th = ''; }
    return {
      cid: myCid,
      name: myNickname(),
      avatarKey,
      thumb: th,
      team: net.myTeam,
      sz: net.role === 'host' ? net.teamSize : undefined,
      host: net.role === 'host',
      code: myCode,
      id: myCode,
      line: currentAttackLine(),
    };
  }

  // ---- 아이디 검색 디렉터리 (접속 중인 친구 아이디 찾기, 사진은 절대 안 보냄) ----
  let dirRoom = null;
  let dirOnline = false;
  let dirPresence = {};
  let dirWaiters = [];
  function initDirectory() {
    if (dirRoom || !hasPlayerId) return;
    dirRoom = new window.DIO_NET.RealtimeRoom({
      topic: 'realtime:domainio:directory',
      clientId: myCid,
      onPresence: list => {
        dirPresence = {};
        for (const m of list) {
          const id = normalizeId(m.id || m.code || '');
          if (isValidId(id)) dirPresence[id] = m;
        }
      },
      onBroadcast: (evt, p) => {
        if (evt === 'q' && p && p.id && p.cid !== myCid) {
          if (myCode && normalizeId(p.id) === myCode) {
            dirRoom.send('a', {
              to: p.cid, id: myCode, name: myNickname(),
              avatarKey: myAvatarKey() === 'photo' ? 'cloud' : myAvatarKey(),
            });
          }
        } else if (evt === 'a' && p && p.to === myCid) {
          const w = dirWaiters.find(w => w.id === normalizeId(p.id));
          if (w) w.resolve(p);
        }
      },
      onStatus: st => {
        dirOnline = st === 'online';
        if (dirOnline) trackDirectory(true);
      },
    });
  }
  let dirTrackTimer = null;
  function trackDirectory(immediate) {
    if (!dirRoom || !dirOnline || !hasPlayerId) return;
    clearTimeout(dirTrackTimer);
    const doIt = () => {
      if (!dirRoom || !dirOnline || !hasPlayerId) return;
      dirRoom.track({
        cid: myCid, id: myCode, code: myCode, name: myNickname(),
        avatarKey: myAvatarKey() === 'photo' ? 'cloud' : myAvatarKey(),
      });
    };
    if (immediate) doIt(); else dirTrackTimer = setTimeout(doIt, 400);
  }
  function searchDirectory(id, timeout = 900) {
    return new Promise(resolve => {
      id = normalizeId(id);
      if (dirPresence[id]) { resolve(dirPresence[id]); return; }
      if (!dirRoom || !dirOnline) { resolve(null); return; }
      let done = false;
      const w = { id, resolve: null };
      const finish = v => {
        if (done) return;
        done = true;
        clearTimeout(tm);
        dirWaiters = dirWaiters.filter(x => x !== w);
        resolve(v);
      };
      w.resolve = finish;
      dirWaiters.push(w);
      dirRoom.send('q', { id, cid: myCid });
      const tm = setTimeout(() => finish(null), timeout);
    });
  }
  let pendingTrack = false;
  let trackTimer = null;
  function trackPresence() {
    if (!net.room) return;
    // 잦은 입력(닉네임 타이핑 등)으로 presence 트랙이 제한에 걸리지 않게 묶어서 보낸다
    clearTimeout(trackTimer);
    trackTimer = setTimeout(() => {
      if (!net.room || !net.room.joined) return;
      myThumb().then(t => {
        if (!net.room || !net.room.joined) return;
        net.room.track(buildPresenceState(t));
      });
    }, 220);
  }

  function connectRoom(code, role) {
    disconnectRoom(true);
    net.code = code;
    net.role = role;
    net.status = 'connecting';
    net.members = [];
    net.myEid = 0;
    net.teamPct = [0, 0];
    net.remoteAngles = {};
    net.teamSize = 2;
    net.sawHost = role === 'host';
    const room = new window.DIO_NET.RealtimeRoom({
      roomCode: code,
      clientId: myCid,
      onPresence: list => onPresence(list),
      onBroadcast: (evt, payload) => onNetBroadcast(evt, payload),
      onStatus: st => {
        net.status = st;
        updateLobbyStatus();
        if (st === 'online') {
          trackPresence();
          if (net.role === 'guest' && !net.sawHost && !net.joinCheckTimer) {
            net.joinCheckTimer = setTimeout(() => {
              net.joinCheckTimer = null;
              if (net.room && net.role === 'guest' && !net.sawHost) {
                showToast('방을 찾을 수 없어요');
                leaveRoom(true);
              }
            }, 2200);
          }
        }
      },
    });
    net.room = room;
  }

  function disconnectRoom(keepSilent) {
    if (net.joinCheckTimer) { clearTimeout(net.joinCheckTimer); net.joinCheckTimer = null; }
    if (net.room) { try { net.room.leave(); } catch {} net.room = null; }
    net.role = null;
    net.status = 'idle';
    net.remoteAngles = {};
  }

  function createRoom() {
    const code = randomCode(6);
    connectRoom(code, 'host');
    openLobby();
  }
  function joinRoom(rawCode) {
    const code = normalizeCode(rawCode);
    if (code.length !== 6) { showToast('방 코드 6자리를 입력해 주세요'); return; }
    connectRoom(code, 'guest');
    openLobby();
  }
  function leaveRoom(silent) {
    disconnectRoom();
    net.status = 'idle';
    setLobbyVisible(false);
    gameMode = 'solo';
    mode = 'title';
    hud.classList.remove('active');
    teamBar.classList.remove('on');
    endOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    refreshModeUI();
    setupMatch(true);
    if (!silent) showToast('방에서 나갔어요');
  }

  function openLobby() {
    startOverlay.classList.add('hidden');
    socialOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    setLobbyVisible(true);
    $('lobbyCode').textContent = net.code || '------';
    drawQR($('lobbyQrBox'), roomPayload(net.code));
    $('lobbyStatus').textContent = net.role === 'host' ? '친구를 기다리는 중' : '연결 중...';
    renderLobbyTeam();
    renderMembers();
    updateLobbyStatus();
  }

  function renderLobbyTeam() {
    $('pickBlue').classList.toggle('sel', net.myTeam === 'blue');
    $('pickRed').classList.toggle('sel', net.myTeam === 'red');
  }

  // 방 멤버들을 팀 정원(teamSize)에 맞춰 배정: 본인이 고른 팀을 우선하되, 초과하면 자동으로 반대 팀
  function computeTeamAssignments(members, teamSize) {
    const cap = Math.max(1, Math.min(3, teamSize || 2));
    const list = members.slice().sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0));
    const counts = { blue: 0, red: 0 };
    const out = new Map();
    for (const m of list) {
      if (!m || !m.cid || out.has(m.cid)) continue;
      let t = m.team === 'red' ? 'red' : 'blue';
      if (counts[t] >= cap) t = t === 'blue' ? 'red' : 'blue';
      if (counts[t] >= cap) continue; // 자리 없음(정원 초과)
      counts[t]++;
      out.set(m.cid, t);
    }
    return out;
  }

  function syncLobbySizeUI() {
    const isHost = net.role === 'host';
    $('teamSizeHint').textContent = isHost ? '내가 정하는 중' : '방장이 정해요';
    document.querySelectorAll('#sizePick .size-btn').forEach(btn => {
      const n = parseInt(btn.dataset.size, 10);
      btn.classList.toggle('sel', n === net.teamSize);
      btn.disabled = !isHost;
    });
  }

  function renderMembers() {
    const teamSize = Math.max(1, Math.min(3, net.teamSize || 2));
    syncLobbySizeUI();
    const list = net.members.slice();
    const assigned = computeTeamAssignments(list, teamSize);
    const byCid = new Map(list.map(m => [m.cid, m]));
    const total = list.length;
    const cap = teamSize * 2;
    $('memberCount').textContent = `${total}/${cap}`;
    const cols = { blue: [], red: [] };
    for (const [cid, team] of assigned) cols[team].push(byCid.get(cid));
    $('blueCount').textContent = `${cols.blue.length}/${teamSize}`;
    $('redCount').textContent = `${cols.red.length}/${teamSize}`;
    for (const team of ['blue', 'red']) {
      const el = $(team === 'blue' ? 'blueSlots' : 'redSlots');
      el.innerHTML = '';
      for (let i = 0; i < teamSize; i++) {
        const m = cols[team][i];
        const row = document.createElement('div');
        if (m) {
          row.className = 'slot-item' + (m.cid === myCid ? ' me' : '');
          row.appendChild(avatarImgFor(m));
          const nm = document.createElement('span');
          nm.className = 'sn';
          nm.textContent = m.name + (m.cid === myCid ? ' (나)' : '') + (m.host ? ' 👑' : '');
          row.appendChild(nm);
        } else {
          row.className = 'slot-item bot';
          const nm = document.createElement('span');
          nm.className = 'sn';
          nm.textContent = '🤖 봇 (빈 자리)';
          row.appendChild(nm);
        }
        el.appendChild(row);
      }
    }
    updateLobbyStatus();
  }

  function updateLobbyStatus() {
    const st = net.status;
    const teamSize = Math.max(1, Math.min(3, net.teamSize || 2));
    const cap = teamSize * 2;
    const humans = net.members.length;
    if (st === 'reconnecting') $('lobbyStatus').textContent = '다시 연결 중...';
    else if (st === 'error') $('lobbyStatus').textContent = '연결 오류. 다시 시도해 주세요';
    else if (humans > cap) $('lobbyStatus').textContent = `정원 초과! 친구 ${humans}명 / 정원 ${cap}명. 인원을 늘리거나 나가 달라고 해주세요`;
    else if (st === 'online') {
      if (net.role === 'host') {
        const bots = cap - Math.min(humans, cap);
        $('lobbyStatus').textContent = humans > 1 ? `시작을 눌러 주세요 (친구 ${Math.min(humans, cap)}명 + 봇 ${bots}명)` : `혼자 시작하면 봇 ${bots}명이 함께해요`;
      } else $('lobbyStatus').textContent = '방장이 시작하면 게임이 열려요';
    }
    const isHost = net.role === 'host';
    $('lobbyStartBtn').style.display = isHost ? 'block' : 'none';
    $('lobbyWaitText').style.display = isHost ? 'none' : 'block';
    if (isHost) $('lobbyStartBtn').style.opacity = (st === 'online' ? '1' : '0.5');
  }

  document.querySelectorAll('#sizePick .size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (net.role !== 'host') { showToast('방장만 팀 인원을 바꿀 수 있어요'); return; }
      net.teamSize = Math.max(1, Math.min(3, parseInt(btn.dataset.size, 10) || 2));
      renderLobbyTeam();
      renderMembers();
      trackPresence();
      playTone(560, 0.06, 'triangle', 0.06);
    });
  });

  function pickTeam(t) {
    const teamSize = Math.max(1, Math.min(3, net.teamSize || 2));
    const assigned = computeTeamAssignments(net.members, teamSize);
    const byCid = new Map(net.members.map(m => [m.cid, m]));
    let count = 0;
    for (const [cid, tm] of assigned) if (tm === t && cid !== myCid) count++;
    if (count >= teamSize) { showToast('그 팀은 이미 꽉 찼어요'); return; }
    net.myTeam = t;
    renderLobbyTeam();
    renderMembers();
    trackPresence();
  }
  $('pickBlue').addEventListener('click', () => pickTeam('blue'));
  $('pickRed').addEventListener('click', () => pickTeam('red'));

  function avatarImgFor(m) {
    const img = document.createElement('img');
    if (m.thumb) img.src = m.thumb;
    else {
      const k = (m.avatarKey && m.avatarKey !== 'photo' && MASCOTS.some(x => x.id === m.avatarKey)) ? m.avatarKey : 'cloud';
      img.src = AV.svgUrl(k);
    }
    return img;
  }

  $('lobbyCloseBtn').addEventListener('click', () => leaveRoom());
  $('leaveRoomBtn').addEventListener('click', () => leaveRoom());
  $('copyCodeBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(net.code);
      showToast('방 코드 복사 완료!');
    } catch {
      showToast('방 코드: ' + net.code);
    }
  });
  $('createRoomBtn').addEventListener('click', () => { closeSocial(); createRoom(); });
  $('joinRoomBtn').addEventListener('click', () => {
    const code = normalizeCode($('roomCodeInput').value);
    if (code.length !== 6) { showToast('방 코드 6자리를 입력해 주세요'); return; }
    closeSocial();
    joinRoom(code);
  });
  $('roomCodeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinRoomBtn').click(); });

  function onPresence(list) {
    const prev = net.members;
    net.members = list;
    // 방장이 고른 팀 인원(1대1/2대2/3대3)을 손님도 따라간다
    const hostM = list.find(m => m && m.host);
    if (hostM && hostM.sz && net.role !== 'host') {
      const sz = Math.max(1, Math.min(3, parseInt(hostM.sz, 10) || 2));
      if (sz !== net.teamSize) net.teamSize = sz;
    }
    // 내가 고른 팀이 정원을 넘으면 반대 팀으로 자동 배정
    if (net.role === 'host' || net.role === 'guest') {
      const assigned = computeTeamAssignments(list, net.teamSize);
      const mine = assigned.get(myCid);
      if (mine && mine !== net.myTeam) { net.myTeam = mine; trackPresence(); }
    }
    // 커스텀 사진 thumb 등록
    for (const m of list) {
      if (m.thumb && m.avatarKey === 'photo') loadFace('r-' + m.cid, m.thumb);
    }
    if (!lobbyOverlay.classList.contains('hidden')) {
      renderMembers();
      updateLobbyStatus();
    }
    if (net.role === 'guest') {
      if (list.some(m => m.host)) {
        net.sawHost = true;
        if (net.joinCheckTimer) { clearTimeout(net.joinCheckTimer); net.joinCheckTimer = null; }
      } else if (net.sawHost && net.status === 'online') {
        if (!lobbyOverlay.classList.contains('hidden') || mode === 'playing') {
          showToast('방장이 나갔어요');
          leaveRoom(true);
          return;
        }
      }
    }
    // 호스트: 게임 중 이탈한 플레이어는 봇으로 전환
    if (net.role === 'host' && mode === 'playing' && gameMode === 'online') {
      for (const e of entities) {
        if (e.controlType === 'remote' && e.cid) {
          const still = list.some(m => m.cid === e.cid);
          const was = prev.some(m => m.cid === e.cid);
          if (was && !still) {
            e.controlType = 'bot';
            e.isBot = true;
            e.aiTimer = 1.0;
          }
        }
      }
    }
  }

  function onNetBroadcast(evt, p) {
    if (evt === 'in') {
      if (net.role === 'host' && p && p.c && p.c !== myCid && typeof p.a === 'number') {
        net.remoteAngles[p.c] = p.a;
      }
      return;
    }
    if (evt === 'rematch') {
      if (net.role === 'host' && mode === 'ended' && gameMode === 'online') {
        startOnlineHost();
      }
      return;
    }
    if (net.role !== 'guest') return;
    if (evt === 'start') {
      startOnlineGuest(p);
    } else if (evt === 's') {
      applyOnlineState(p);
    } else if (evt === 'g') {
      applyGrid(p);
    } else if (evt === 'end') {
      applyOnlineEnd(p);
    } else if (evt === 'lobby') {
      if (mode === 'playing' || mode === 'ended') { mode = 'title'; hud.classList.remove('active'); teamBar.classList.remove('on'); endOverlay.classList.add('hidden'); openLobby(); }
    }
  }

  // ---- Host: build roster & start ----
  function buildRoster() {
    const teamSize = Math.max(1, Math.min(3, net.teamSize || 2));
    const list = net.members.slice().sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0));
    if (!list.some(m => m.cid === myCid)) list.unshift(buildPresenceState(''));
    const assigned = computeTeamAssignments(list, teamSize);
    const roster = [];
    let eid = 1;
    let blue = 0, red = 0;
    const usedMascots = new Set();
    for (const m of list) {
      const team = assigned.get(m.cid);
      if (!team) continue; // 정원 초과로 이번 판에 못 들어오는 친구
      let avatarKey = m.avatarKey;
      if (!avatarKey || avatarKey === 'photo' || !MASCOTS.some(x => x.id === avatarKey)) {
        avatarKey = 'r-' + m.cid;
        if (m.thumb) loadFace('r-' + m.cid, m.thumb);
      } else {
        usedMascots.add(avatarKey);
      }
      if (team === 'blue') blue++; else red++;
      roster.push({ eid: eid++, cid: m.cid, name: m.name || '플레이어', team, avatarKey, thumb: m.thumb || '', bot: false, line: (m.line || '').slice(0, 20) });
    }
    // 빈 자리는 봇으로 채워 항상 팀 인원을 꽉 채춘다 (1대1=2명, 2대2=4명, 3대3=6명)
    const botPool = MASCOTS.filter(m => !usedMascots.has(m.id));
    for (let k = botPool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [botPool[k], botPool[j]] = [botPool[j], botPool[k]]; }
    let bi = 0;
    while (blue < teamSize || red < teamSize) {
      const team = blue < teamSize && (blue <= red || red >= teamSize) ? 'blue' : 'red';
      const m = botPool[bi % Math.max(1, botPool.length)] || MASCOTS[bi % MASCOTS.length];
      bi++;
      roster.push({ eid: eid++, cid: 'bot' + eid, name: m.label, team, avatarKey: m.id, thumb: '', bot: true });
      if (team === 'blue') blue++; else red++;
    }
    return roster;
  }

  function startOnlineHost() {
    if (net.role !== 'host' || net.status !== 'online') { showToast('연결을 기다리는 중...'); return; }
    const roster = buildRoster();
    net.roster = roster;
    net.myEid = (roster.find(r => r.cid === myCid) || roster[0]).eid;
    if (net.room) net.room.send('start', { roster });
    startOnlineMatch(roster, true);
  }

  function startOnlineGuest(payload) {
    const roster = payload.roster || [];
    net.roster = roster;
    net.myEid = (roster.find(r => r.cid === myCid) || {}).eid || 0;
    if (!net.myEid) {
      // 정원 초과로 이번 판에 못 들어가는 경우: 대기실에 그대로 머무른다
      showToast('팀 정원이 가득 차 이번 판은 참여할 수 없어요');
      return;
    }
    for (const r of roster) {
      if (r.thumb && r.avatarKey && r.avatarKey.startsWith('r-')) loadFace(r.avatarKey, r.thumb);
    }
    startOnlineMatch(roster, false);
  }

  function startOnlineMatch(roster, isHost) {
    gameMode = 'online';
    mode = 'playing';
    startOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    socialOverlay.classList.add('hidden');
    setLobbyVisible(false);
    hud.classList.add('active');
    splitDivider.classList.remove('active');
    p1Badge.style.display = 'none';
    hudBox1.classList.remove('p1-split');
    hudBox2.style.display = 'none';
    teamBar.classList.add('on');
    teamTimeLeft = 90;
    teamEnding = false;
    hud.classList.add('team-mode');
    hud.classList.remove('pvp-mode');
    setTeamHud(true);
    boardEl.style.display = 'flex';
    miniCanvas.style.display = 'block';

    initArena();
    entities = [];
    entityById.clear();
    particles = []; floats = []; shockwaves = []; clashes = []; pads = []; expansions = [];
    padRespawnTimer = 0.4;
    netEvents = [];
    net.remoteAngles = {};
    resetSoloBuffs();
    net.matchTime = 0;
    net.ending = false;
    net.teamPct = [0, 0];
    inputAngle1 = null;
    pointer1 = null;

    for (const r of roster) {
      const palette = r.team === 'blue' ? BLUE_TEAM : RED_TEAM;
      let ctype;
      if (r.bot) ctype = 'bot';
      else if (isHost) ctype = r.cid === myCid ? 'p1' : 'remote';
      else ctype = r.cid === myCid ? 'p1' : 'view';
      const e = createEntity(r.eid, r.name, palette, r.avatarKey, ctype, r.team);
      e.cid = r.cid;
      e.attackLine = r.bot ? '' : (r.line || '');
      entities.push(e);
      entityById.set(e.id, e);
    }

    if (isHost) {
      for (const e of entities) spawnEntity(e, null);
      for (let i = 0; i < MAX_PADS; i++) spawnPad();
      territoryDirty = true;
      rebuildSideCanvas();
      recountAll();
      // 바로 첫 상태 전송
      lastNetStateSent = 0;
    } else {
      // 손님: 호스트 상태를 기다리며 엔티티 자리만 잡아 둔다
      for (const e of entities) {
        e.alive = true;
        const sp = spawnEntity(e, { x: Math.cos(e.id * 1.7) * 200, y: Math.sin(e.id * 1.7) * 200 });
      }
      territoryDirty = true;
      rebuildSideCanvas();
    }

    leaderId = entities.length ? entities[0].id : 0;
    const me = entityById.get(net.myEid);
    if (me) { cam1.x = me.x; cam1.y = me.y; cam1.zoom = 0.98; }
    updateLeaderboard(true);
    drawMinimap();
    playTone(440, 0.1, 'triangle', 0.07, 180);
  }

  function checkOnlineWin() {
    // 2팀전은 제한시간 종료나 팀 전멸로만 승부가 난다
    if (mode !== 'playing') return;
    const [b, r] = teamPcts();
    net.teamPct = [b, r];
  }

  function endTeamMatch(winnerTeam) {
    if (mode !== 'playing' || teamEnding) return;
    teamEnding = true;
    const [b, r] = teamPcts();
    net.teamPct = [b, r];
    const online = gameMode === 'online';
    if (online) {
      net.ending = true;
      if (net.role === 'host' && net.room) net.room.send('end', { w: winnerTeam, tb: [b, r] });
    }
    showTeamEnd(winnerTeam, [b, r], online);
  }

  let onlineEndStats = null;
  function showTeamEnd(winnerTeam, tb, online) {
    mode = 'ended';
    pointer1 = null; pointer2 = null;
    hud.classList.remove('active');
    splitDivider.classList.remove('active');
    teamBar.classList.remove('on');
    respawnBlueEl.classList.remove('on');
    respawnRedEl.classList.remove('on');
    const me = online ? entityById.get(net.myEid) : null;
    onlineEndStats = { w: winnerTeam, tb, kills: me ? me.kills : 0 };
    resultTitle.textContent = `${winnerTeam === 'blue' ? '🔵 파랑팀' : '🔴 빨강팀'} 승리! 👑`;
    resultTitle.className = 'result-title win';
    lblStat1.textContent = '파랑 점령률';
    lblStat2.textContent = '빨강 점령률';
    lblStat3.textContent = '내 처치';
    statPct.textContent = `${(tb[0] || 0).toFixed(1)}%`;
    statKills.textContent = `${(tb[1] || 0).toFixed(1)}%`;
    statBest.textContent = online ? `${onlineEndStats.kills || 0}` : `${(tb[0] >= tb[1] ? '🔵' : '🔴')}`;
    if (!online) lblStat3.textContent = '승리 팀';
    retryBtn.style.display = 'block';
    retryBtn.textContent = '🔁 같이 다시하기';
    backHomeBtn.textContent = online ? '대기실로' : '캐릭터 선택';
    endOverlay.classList.remove('hidden');
    playTone(winnerTeam === 'blue' ? 620 : 520, 0.25, 'triangle', 0.1, 180);
  }

  function applyOnlineEnd(p) {
    if (mode !== 'playing') return;
    net.teamPct = p.tb || net.teamPct;
    teamEnding = true;
    showTeamEnd(p.w || 'blue', p.tb || net.teamPct, true);
  }

  // ---- Guest state application ----
  function applyOnlineState(s) {
    if (mode !== 'playing' || gameMode !== 'online') return;
    net.lastStateAt = performance.now();
    const arr = s.e || [];
    for (const row of arr) {
      const e = entityById.get(row[0]);
      if (!e) continue;
      e.x = row[1]; e.y = row[2]; e.angle = row[3];
      e.alive = !!row[4];
      e.pct = row[5]; e.kills = row[6];
      e.wallBoost = row[7]; e.outside = !!row[8];
      e.jumpZ = row[9]; e.jumpScale = row[10];
      if (row[11] != null) e.respawnTimer = row[11];
    }
    const tr = s.tr || {};
    for (const e of entities) {
      const t = tr[e.id];
      if (t && t.length >= 2) {
        const pts = [];
        for (let i = 0; i < t.length; i += 2) pts.push({ x: t[i], y: t[i + 1] });
        e.trail = pts;
      } else if (e.trail.length) {
        e.trail = [];
      }
    }
    const cf = s.cf || {};
    for (const e of entities) {
      const c = cf[e.id];
      if (c && c.length) {
        e.capturedFaces = c.map(r => ({ faceId: r[0], x: r[1], y: r[2], color: r[3], side: '#000' }));
      } else if (e.capturedFaces.length) {
        e.capturedFaces = [];
      }
    }
    // pads
    const pArr = s.p || [];
    pads = pArr.map(p => ({
      x: p[0], y: p[1],
      holder: p[2] ? (entityById.get(p[2]) || null) : null,
      timer: p[3], curR: p[4] || 0,
      pulse: performance.now() * 0.0025 + (p[0] % 7),
      cooldown: 0,
    }));
    // expansions
    expansions = (s.x || []).map(x => ({ x: x[0], y: x[1], curR: x[2], owner: entityById.get(x[3]) || entities[0] }));
    // clashes
    clashes = (s.cl || []).map(c => ({ mx: c[0], my: c[1] }));
    net.teamPct = s.tb || [0, 0];
    if (s.tm != null) teamTimeLeft = s.tm;
    leaderId = s.ld || leaderId;

    if (s.ev && s.ev.length) for (const ev of s.ev) handleGuestEvent(ev);

    const me = entityById.get(net.myEid);
    if (me && me.alive) {
      cam1.x += (me.x - cam1.x) * 0.35;
      cam1.y += (me.y - cam1.y) * 0.35;
      const z = Math.max(0.56, 1.04 - Math.min(0.45, me.pct * 0.0085));
      cam1.zoom += (z - cam1.zoom) * 0.08;
    }
  }

  function handleGuestEvent(ev) {
    if (!ev) return;
    if (ev.k === 'b') {
      shockwaves.push({ x: ev.x, y: ev.y, r: ev.st === 1 ? 12 : ev.st === 2 ? 80 : 110, maxR: ev.st === 3 ? 180 : 130, color: ev.c || '#facc15', life: 0.34, maxLife: 0.34, lineWidth: ev.st === 3 ? 12 : 8 });
      spawnBurst(ev.x, ev.y, ev.st === 3 ? '#facc15' : (ev.c || '#f59e0b'), ev.st === 3 ? 26 : 12);
      const me = entityById.get(net.myEid);
      if (me) addFloat(ev.x, ev.y - 46 - ev.st * 6, ev.st === 3 ? '퉁!!' : '퉁!', '#f59e0b');
      const freqs = [0, 260, 380, 570];
      playTone(freqs[ev.st] || 260, ev.st === 3 ? 0.22 : 0.13, 'triangle', 0.1, 140);
      if (ev.st === 3) { shakeTime = 0.26; shakeMag = 8; }
      else { shakeTime = 0.12; shakeMag = 4; }
    } else if (ev.k === 'ko') {
      spawnBurst(ev.x, ev.y, ev.c || '#ef4444', 26);
      spawnBurst(ev.x, ev.y, '#ffffff', 10);
      addFloat(ev.x, ev.y - 24, 'KO!', '#ef4444');
      playTone(ev.ki === net.myEid ? 800 : 520, 0.14, 'square', 0.07, 240);
      if (ev.ki === net.myEid) { showToast(`${ev.n} 처치!`); shakeTime = 0.2; shakeMag = 6; showKillStreak(ev.sk || 1); }
    } else if (ev.k === 'cap') {
      addFloat(ev.x, ev.y - 28, ev.tx, ev.c || '#ffffff');
    } else if (ev.k === 'cl') {
      shockwaves.push({ x: ev.x, y: ev.y, r: 12, maxR: 58, color: '#facc15', life: 0.35, maxLife: 0.35, lineWidth: 6 });
    } else if (ev.k === 'say') {
      const sp = entityById.get(ev.id);
      if (sp) sp.bubble = { text: String(ev.tx || '').slice(0, 20), t: 1.8, max: 1.8 };
    }
  }

  // ---- Host: state broadcast ----
  const r0 = v => Math.round(v);
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  let lastNetStateSent = 0;
  let lastNetGridSent = 0;
  let netStateInterval = 68; // ms (~15Hz)

  function encodeOwnerRLE() {
    const bytes = [];
    const n = owner.length;
    let i = 0;
    while (i < n) {
      const v = owner[i];
      let c = 1;
      while (i + c < n && owner[i + c] === v && c < 255) c++;
      bytes.push(v, c);
      i += c;
    }
    let bin = '';
    const CH = 0x8000;
    for (let k = 0; k < bytes.length; k += CH) {
      bin += String.fromCharCode.apply(null, bytes.slice(k, k + CH));
    }
    return btoa(bin);
  }

  function decodeOwnerRLE(b64) {
    const bin = atob(b64);
    let p = 0;
    for (let i = 0; i < bin.length; i += 2) {
      const v = bin.charCodeAt(i);
      const c = bin.charCodeAt(i + 1);
      for (let k = 0; k < c; k++) owner[p++] = v;
    }
  }

  function sendNetState() {
    if (!net.room || net.role !== 'host') return;
    const now = performance.now();
    if (now - lastNetStateSent < netStateInterval) return;
    lastNetStateSent = now;

    const eArr = [];
    const tr = {};
    const cf = {};
    for (const e of entities) {
      eArr.push([e.id, r0(e.x), r0(e.y), r2(e.angle), e.alive ? 1 : 0, r1(e.pct), e.kills, r2(e.wallBoost), e.outside ? 1 : 0, Math.round(e.jumpZ || 0), r2(e.jumpScale || 1), e.alive ? 0 : r1(Math.max(0, e.respawnTimer))]);
      if (e.outside && e.trail.length) {
        const t = [];
        for (const pt of e.trail) { t.push(r0(pt.x), r0(pt.y)); }
        tr[e.id] = t;
      }
      if (e.capturedFaces.length) {
        cf[e.id] = e.capturedFaces.map(f => [f.faceId, r0(f.x), r0(f.y), f.color]);
      }
    }
    const pArr = pads.map(p => [r0(p.x), r0(p.y), p.holder ? p.holder.id : 0, r2(p.timer), Math.round(p.curR || 0)]);
    const xArr = expansions.map(x => [r0(x.x), r0(x.y), Math.round(x.curR), x.owner.id]);
    const clArr = clashes.map(c => [r0(c.mx), r0(c.my)]);
    const [b, r] = teamPcts();
    net.teamPct = [b, r];
    const ev = netEvents;
    netEvents = [];

    net.room.send('s', {
      e: eArr, tr, cf, p: pArr, x: xArr, cl: clArr,
      tb: [r1(b), r1(r)], ld: leaderId, tm: r1(teamTimeLeft), ev,
    });

    if (territoryDirty && now - lastNetGridSent > 420) {
      lastNetGridSent = now;
      territoryDirty = false;
      try { net.room.send('g', { d: encodeOwnerRLE() }); } catch {}
    }
  }

  let gridApplyScheduled = false;
  let pendingGrid = null;
  function applyGrid(p) {
    if (!p || !p.d) return;
    pendingGrid = p.d;
    if (gridApplyScheduled) return;
    gridApplyScheduled = true;
    requestAnimationFrame(() => {
      gridApplyScheduled = false;
      const d = pendingGrid;
      pendingGrid = null;
      if (!d || gameMode !== 'online' || mode !== 'playing') return;
      try {
        decodeOwnerRLE(d);
      } catch { return; }
      rebuildClientTerritoryFromGrid();
    });
  }

  function rebuildClientTerritoryFromGrid() {
    for (const e of entities) {
      if (!e.vCtx) continue;
      e.vCtx.clearRect(0, 0, V_SIZE, V_SIZE);
    }
    const step = CELL * V_SCALE;
    const byId = new Map();
    for (const e of entities) byId.set(e.id, e);
    // 행 단위로 같은 소유자의 연속 구간을 묶어 그린다
    for (let gy = 0; gy < GRID; gy++) {
      const rowOff = gy * GRID;
      let gx = 0;
      while (gx < GRID) {
        const v = owner[rowOff + gx];
        if (v === OWNER_EMPTY || v === OWNER_OOB) { gx++; continue; }
        let end = gx + 1;
        while (end < GRID && owner[rowOff + end] === v) end++;
        const e = byId.get(v);
        if (e && e.vCtx) {
          const x = toVX((gx - HALF) * CELL);
          const y = toVY((gy - HALF) * CELL);
          const w = (end - gx) * step;
          e.vCtx.fillStyle = e.palette.main;
          e.vCtx.fillRect(x, y, w + 0.6, step + 0.6);
        }
        gx = end;
      }
    }
    sideDirty = true;
  }

  // ---- Buttons ----
  playBtn.addEventListener('click', () => {
    if (gameMode === 'online') return;
    startGame();
  });
  retryBtn.addEventListener('click', () => {
    if (gameMode === 'online') {
      if (net.role === 'host') {
        if (net.status === 'online') startOnlineHost();
      } else if (net.role === 'guest' && net.room) {
        net.room.send('rematch', { c: myCid });
        showToast('방장에게 다시하기 요청!');
      }
      return;
    }
    startGame();
  });
  $('lobbyStartBtn').addEventListener('click', () => { startOnlineHost(); });

  function backToLobby() {
    if (gameMode !== 'online') return;
    if (net.role === 'host') {
      if (net.room) net.room.send('lobby', {});
      mode = 'title';
      hud.classList.remove('active');
      teamBar.classList.remove('on');
      endOverlay.classList.add('hidden');
      setupMatch(true);
      openLobby();
    } else {
      mode = 'title';
      hud.classList.remove('active');
      teamBar.classList.remove('on');
      endOverlay.classList.add('hidden');
      setupMatch(true);
      openLobby();
    }
  }

  backHomeBtn.addEventListener('click', () => {
    if (gameMode === 'online') { backToLobby(); return; }
    mode = 'title';
    endOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    splitDivider.classList.remove('active');
    setupMatch(true);
  });
  btnHome.addEventListener('click', () => {
    if (gameMode === 'online') {
      if (mode === 'playing') {
        leaveRoom();
      }
      return;
    }
    mode = 'title';
    hud.classList.remove('active');
    endOverlay.classList.add('hidden');
    splitDivider.classList.remove('active');
    startOverlay.classList.remove('hidden');
    setupMatch(true);
  });
  btnMute.addEventListener('click', () => {
    muted = !muted;
    storage.set('dio_muted', muted ? '1' : '0');
    updateMuteBtn();
  });

  // ---- Guest input sending ----
  let lastInputSent = 0, lastSentAngle = null;
  function sendGuestInput() {
    if (gameMode !== 'online' || net.role !== 'guest' || mode !== 'playing') return;
    if (inputAngle1 === null || !net.room) return;
    const now = performance.now();
    if (now - lastInputSent < 45) return;
    if (lastSentAngle !== null && Math.abs(wrapAngle(inputAngle1 - lastSentAngle)) < 0.01) return;
    lastInputSent = now;
    lastSentAngle = inputAngle1;
    net.room.send('in', { c: myCid, a: r2(inputAngle1) });
  }

  // ---- Deep link hash (#room=CODE / #friend=CODE&name=...) ----
  function handleHashLink() {
    const hash = (location.hash || '').replace(/^#/, '');
    if (!hash) return;
    const p = parsePayload('https://x/#' + hash);
    if (!p) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    if (p.type === 'room') { joinRoom(p.code); }
    else if (p.type === 'friend') { addFriend(p.code, p.name); openSocial(); }
  }

  // ---- Main Loop ----
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const isGuestView = (gameMode === 'online' && mode === 'playing' && net.role === 'guest');

    if (isGuestView) {
      updateFx(dt);
      sendGuestInput();
    } else if (mode !== 'ended') {
      update(dt);
      if (gameMode === 'online' && mode === 'playing' && net.role === 'host') sendNetState();
    }

    render();
    if (mode === 'playing') {
      updateLeaderboard(false);
      drawMinimap();
    }
    requestAnimationFrame(loop);
  }

  // ---- First-launch onboarding: 내 아이디 설정 (건너뛰기 없음) ----
  const onboardOverlay = $('onboardOverlay');
  const obIdInput = $('obIdInput');
  const obNameInput = $('obNameInput');
  const obMsg = $('obMsg');
  const obStartBtn = $('obStartBtn');
  let obCheckSeq = 0, obAvailable = false, obChecking = false, obDebounce = null;

  function openOnboard() {
    onboardOverlay.classList.remove('hidden');
    startOverlay.classList.add('hidden');
    obIdInput.value = '';
    obNameInput.value = savedName || '';
    obMsg.className = 'ob-msg';
    obMsg.textContent = '영문 소문자, 숫자, _ 3~16자';
    obStartBtn.disabled = true;
    obAvailable = false; obChecking = false;
    setTimeout(() => { try { obIdInput.focus(); } catch {} }, 150);
  }
  function validateObId() {
    const raw = obIdInput.value || '';
    const id = normalizeId(raw);
    if (raw !== id) obIdInput.value = id;
    if (!isValidId(id)) {
      obStartBtn.disabled = true;
      obAvailable = false;
      obMsg.className = 'ob-msg';
      obMsg.textContent = id ? '영문 소문자, 숫자, _ 3~16자로 입력해 주세요' : '아이디는 영문 소문자, 숫자, _ 3~16자';
      return null;
    }
    return id;
  }
  obIdInput.addEventListener('input', () => {
    const id = validateObId();
    clearTimeout(obDebounce);
    if (!id) { obCheckSeq++; obChecking = false; return; }
    obChecking = true; obAvailable = false;
    obStartBtn.disabled = true;
    obMsg.className = 'ob-msg';
    obMsg.textContent = '아이디 확인 중...';
    const seq = ++obCheckSeq;
    obDebounce = setTimeout(async () => {
      const hit = await searchDirectory(id, 700);
      if (seq !== obCheckSeq) return;
      obChecking = false;
      if (hit && hit.cid !== myCid && normalizeId(hit.id || '') === id) {
        obAvailable = false; obStartBtn.disabled = true;
        obMsg.className = 'ob-msg';
        obMsg.textContent = '이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요';
      } else {
        obAvailable = true; obStartBtn.disabled = false;
        obMsg.className = 'ob-msg ok';
        obMsg.textContent = '사용 가능한 아이디예요!';
      }
    }, 280);
  });
  obStartBtn.addEventListener('click', async () => {
    const id = validateObId();
    if (!id || obChecking) return;
    if (!obAvailable) {
      const hit = await searchDirectory(id, 700);
      if (hit && hit.cid !== myCid && normalizeId(hit.id || '') === id) {
        obMsg.className = 'ob-msg';
        obMsg.textContent = '이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요';
        return;
      }
    }
    myCode = id;
    hasPlayerId = true;
    storage.set('dio_player_id', id);
    const nick = (obNameInput.value || '').trim().slice(0, 10);
    if (nick) { nameInput.value = nick; storage.set('dio_name', nick); }
    onboardOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    initDirectory();
    trackDirectory();
    showToast('환영해요, ' + myNickname() + '!');
  });

  // ---- Boot ----
  setupMatch(true);
  window.__dio = {
    state: () => ({
      mode, gameMode, role: net.role, status: net.status, code: net.code,
      myEid: net.myEid, members: net.members.length,
      online: gameMode === 'online' && net.role === 'guest',
      entities: entities.map(e => ({
        id: e.id, name: e.name, team: e.team, x: Math.round(e.x), y: Math.round(e.y),
        alive: e.alive, pct: +(e.pct || 0).toFixed(1), kills: e.kills,
        outside: e.outside, trail: e.trail.length, bubble: e.bubble ? e.bubble.text : '',
        faces: e.capturedFaces.length, faceId: e.faceId,
      })),
      pads: pads.length, teamPct: net.teamPct.slice(),
      cam: { x: Math.round(cam1.x), y: Math.round(cam1.y), zoom: +cam1.zoom.toFixed(2) },
      friends: getFriends().length, myCode, hasPlayerId, photoPrivate,
      faceKeys: Object.keys(faceImgs),
    }),
  };
  renderFriends();
  if (!hasPlayerId) {
    openOnboard();
  } else {
    nameInput.value = savedName;
    initDirectory();
  }
  requestAnimationFrame(loop);
  setTimeout(() => { handleHashLink(); }, 60);
})();
