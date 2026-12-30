const state = {
  view: 'splash',
  tool: 'brush',
  brushEffect: 'round',
  brushSize: 6,
  rgba: { a: 255, r: 213, g: 0, b: 178 },
  prevHex: '#00ffff',
  paletteMode: 'todas',
  paletteImage: null,
  drawing: false,
  lastPt: null,
  dirty: false,
  projectName: 'arte-spfe',
  filterSourceCanvas: document.createElement('canvas'),
  workingFilterCanvas: document.createElement('canvas'),
  frames: Array.from({ length: 32 }, () => null),
  activeFrame: 0,
  playTimer: null,
};

const PALETTE_SOURCES = {
  todas: '../Resources/Todas as cores 1.png',
  redondo: '../Resources/Cor redondo.png',
  quadrado: '../Resources/Circuloquadrado.png',
};

const BRUSH_NAMES = {
  round: 'Linha Comum',
  square: 'Linhas Ligadas',
  soft: 'Tiag Suave',
  cubes: 'Cubos de Linhas',
  spray: 'The Linhas',
};

const mainCanvas = document.getElementById('mainCanvas');
const mainCtx = mainCanvas.getContext('2d', { willReadFrequently: true });
const miniCanvas = document.getElementById('miniPreviewCanvas');
const miniCtx = miniCanvas.getContext('2d', { willReadFrequently: true });
const paletteCanvas = document.getElementById('paletteCanvas');
const paletteCtx = paletteCanvas.getContext('2d', { willReadFrequently: true });
const efxCanvas = document.getElementById('efxCanvas');
const efxCtx = efxCanvas.getContext('2d', { willReadFrequently: true });
const consolidatedCanvas = document.getElementById('consolidatedCanvas');
const consolidatedCtx = consolidatedCanvas.getContext('2d', { willReadFrequently: true });

function setStatus(msg) {
  document.getElementById('statusMessage').textContent = msg;
}

function rgbaCss(c = state.rgba) {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${(c.a / 255).toFixed(2)})`;
}

function rgbHex(r, g, b) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function updateColorUI() {
  const { a, r, g, b } = state.rgba;
  document.getElementById('sliderA').value = String(a);
  document.getElementById('sliderR').value = String(r);
  document.getElementById('sliderG').value = String(g);
  document.getElementById('sliderB').value = String(b);

  const cur = rgbaCss();
  document.getElementById('swatchCurrent').style.backgroundColor = cur;
  document.getElementById('swatchPrevious').style.backgroundColor = state.prevHex;
  document.getElementById('brushDotPreview').style.backgroundColor = cur;
  document.getElementById('spherePreview').style.backgroundColor = rgbHex(r, g, b);

  const txt = `${r};${g};${b}`;
  document.getElementById('rgbCodeLabel').textContent = txt;
  document.getElementById('statusColor').textContent = txt;
}

function switchView(nextView) {
  state.view = nextView;
  document.getElementById('viewSplash').hidden = nextView !== 'splash';
  document.getElementById('viewEditor').hidden = nextView !== 'editor';
  document.getElementById('viewFilters').hidden = nextView !== 'filters';

  document.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.setAttribute('aria-selected', btn.dataset.view === nextView ? 'true' : 'false');
  });

  if (nextView === 'filters') {
    syncEditorToFilters();
    setStatus('Modo Filtros ativo (ColorMatrix 5x5 + Pixel a Pixel)');
    document.getElementById('windowTitleText').textContent = 'Show Photo Foto Editor (Filtros)';
  } else if (nextView === 'editor') {
    setStatus(`Editando ${state.projectName} (${mainCanvas.width} x ${mainCanvas.height})`);
    document.getElementById('windowTitleText').textContent = `Show Photo Foto Editor (${state.projectName})`;
  } else {
    setStatus('Tela Inicial · Show Photo Foto Editor');
    document.getElementById('windowTitleText').textContent = 'Show Photo Foto Editor';
  }
}

function loadSampleArtwork(openEditor = false) {
  const img = new Image();
  img.onload = () => {
    mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    mainCtx.drawImage(img, 0, 0, mainCanvas.width, mainCanvas.height);
    state.dirty = true;
    document.getElementById('dirtyDot').hidden = false;
    updateMiniPreview();
    setStatus('SpleshArt carregada no canvas');
    if (openEditor) switchView('editor');
  };
  img.src = '../Resources/SpleshArt.png';
}

function initBlankCanvas(w, h, bgHex, alphaVal, name) {
  mainCanvas.width = w;
  mainCanvas.height = h;
  mainCtx.clearRect(0, 0, w, h);
  if (alphaVal > 0) {
    const r = parseInt(bgHex.slice(1, 3), 16);
    const g = parseInt(bgHex.slice(3, 5), 16);
    const b = parseInt(bgHex.slice(5, 7), 16);
    mainCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alphaVal / 255).toFixed(2)})`;
    mainCtx.fillRect(0, 0, w, h);
  }
  state.projectName = name || 'projeto-spfe';
  document.getElementById('projectBadge').textContent = `${state.projectName}: ${w} x ${h}`;
  updateMiniPreview();
}

function updateMiniPreview() {
  miniCtx.clearRect(0, 0, miniCanvas.width, miniCanvas.height);
  miniCtx.drawImage(mainCanvas, 0, 0, miniCanvas.width, miniCanvas.height);
}

function loadPalette(mode) {
  state.paletteMode = mode;
  document.querySelectorAll('.chip[data-palette]').forEach((c) => {
    c.classList.toggle('active', c.dataset.palette === mode);
  });
  const img = new Image();
  img.onload = () => {
    paletteCtx.clearRect(0, 0, paletteCanvas.width, paletteCanvas.height);
    paletteCtx.drawImage(img, 0, 0, paletteCanvas.width, paletteCanvas.height);
    state.paletteImage = img;
  };
  img.src = PALETTE_SOURCES[mode];
}

function getCanvasPoint(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: Math.round((evt.clientX - rect.left) * scaleX),
    y: Math.round((evt.clientY - rect.top) * scaleY),
  };
}

function drawBrushStroke(fromPt, toPt) {
  const size = state.brushSize;
  const color = state.tool === 'eraser' ? '#121418' : rgbaCss();

  mainCtx.save();
  mainCtx.strokeStyle = color;
  mainCtx.fillStyle = color;
  mainCtx.lineWidth = size;

  if (state.brushEffect === 'square') {
    mainCtx.lineCap = 'square';
    mainCtx.lineJoin = 'miter';
  } else {
    mainCtx.lineCap = 'round';
    mainCtx.lineJoin = 'round';
  }

  if (state.brushEffect === 'soft') {
    mainCtx.shadowBlur = Math.max(4, size * 0.8);
    mainCtx.shadowColor = color;
  }

  if (state.brushEffect === 'cubes') {
    mainCtx.fillRect(toPt.x - size / 2, toPt.y - size / 2, size, size);
  } else if (state.brushEffect === 'spray') {
    for (let k = 0; k < 14; k += 1) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * size * 1.4;
      mainCtx.fillRect(toPt.x + Math.cos(ang) * rad, toPt.y + Math.sin(ang) * rad, 2, 2);
    }
  } else {
    mainCtx.beginPath();
    mainCtx.moveTo(fromPt.x, fromPt.y);
    mainCtx.lineTo(toPt.x, toPt.y);
    mainCtx.stroke();
  }

  mainCtx.restore();
}

function handleCanvasDown(evt) {
  const pt = getCanvasPoint(mainCanvas, evt);
  if (state.tool === 'eyedropper') {
    const px = mainCtx.getImageData(
      Math.max(0, Math.min(mainCanvas.width - 1, pt.x)),
      Math.max(0, Math.min(mainCanvas.height - 1, pt.y)),
      1,
      1
    ).data;
    state.prevHex = rgbHex(state.rgba.r, state.rgba.g, state.rgba.b);
    state.rgba = { r: px[0], g: px[1], b: px[2], a: px[3] || 255 };
    updateColorUI();
    setStatus(`Conta-gotas capturou RGB(${px[0]}, ${px[1]}, ${px[2]})`);
    return;
  }
  state.drawing = true;
  state.lastPt = pt;
  drawBrushStroke(pt, pt);
  state.dirty = true;
  document.getElementById('dirtyDot').hidden = false;
  updateMiniPreview();
}

function handleCanvasMove(evt) {
  const pt = getCanvasPoint(mainCanvas, evt);
  document.getElementById('statusCoords').textContent = `${pt.x} X ${pt.y}`;
  if (!state.drawing || !state.lastPt) return;
  drawBrushStroke(state.lastPt, pt);
  state.lastPt = pt;
}

function handleCanvasUp() {
  if (!state.drawing) return;
  state.drawing = false;
  state.lastPt = null;
  updateMiniPreview();
}

/* ==================== FRM_FILTROS (ColorMatrix 5x5 + Pixel a Pixel + Timeline) ==================== */
const MATRIX_PRESETS = [
  { id: 'none', name: 'Sem Filtros', gain: [1, 1, 1], bias: [0, 0, 0] },
  { id: 'bw', name: 'Preto e Branco', bw: true },
  { id: 'luz', name: 'Luz Timida', gain: [1.35, 1.5, 1.4], bias: [12, 12, 12] },
  { id: 'win', name: 'Azulao', gain: [1, 1, 1], bias: [0, 0, 95] },
  { id: 'louco', name: 'Filtro do Louco', matrix: [0.393, 0.849, 0.272, 1.069, 0.686, 0.534, 0.189, 0.168, 0.631] },
  { id: 'fof', name: 'Luz Nervozinha', gain: [1.2, 1.45, 1.7], bias: [0, 0, 0] },
  { id: 'diff', name: 'Tons Diferenciados', matrix: [0.693, 0.349, 0.272, 0.769, 0.886, 0.534, 0.189, 0.168, 0.95] },
];

function applyMatrixPresetToData(srcData, preset, extraRgb = [0, 0, 0]) {
  const out = new Uint8ClampedArray(srcData);
  const [er, eg, eb] = extraRgb;
  const rBoost = 1 + er * 0.1;
  const gBoost = 1 + eg * 0.1;
  const bBoost = 1 + eb * 0.1;

  for (let i = 0; i < out.length; i += 4) {
    let r = out[i];
    let g = out[i + 1];
    let b = out[i + 2];

    if (preset.bw) {
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      r = g = b = y;
    } else if (preset.matrix) {
      const m = preset.matrix;
      const nr = r * m[0] + g * m[1] + b * m[2];
      const ng = r * m[3] + g * m[4] + b * m[5];
      const nb = r * m[6] + g * m[7] + b * m[8];
      r = nr; g = ng; b = nb;
    } else if (preset.gain) {
      r = r * preset.gain[0] + preset.bias[0];
      g = g * preset.gain[1] + preset.bias[1];
      b = b * preset.gain[2] + preset.bias[2];
    }

    out[i] = Math.min(255, Math.max(0, r * rBoost));
    out[i + 1] = Math.min(255, Math.max(0, g * gBoost));
    out[i + 2] = Math.min(255, Math.max(0, b * bBoost));
  }
  return out;
}

function renderEfxCanvas(imgDataObj) {
  state.workingFilterCanvas.width = efxCanvas.width;
  state.workingFilterCanvas.height = efxCanvas.height;
  const wCtx = state.workingFilterCanvas.getContext('2d', { willReadFrequently: true });
  wCtx.putImageData(imgDataObj, 0, 0);
  efxCtx.clearRect(0, 0, efxCanvas.width, efxCanvas.height);
  efxCtx.drawImage(state.workingFilterCanvas, 0, 0, efxCanvas.width, efxCanvas.height);
}

function renderConsolidated(srcCanvas) {
  consolidatedCtx.clearRect(0, 0, consolidatedCanvas.width, consolidatedCanvas.height);
  consolidatedCtx.drawImage(srcCanvas, 0, 0, consolidatedCanvas.width, consolidatedCanvas.height);
}

function syncEditorToFilters() {
  state.filterSourceCanvas.width = efxCanvas.width;
  state.filterSourceCanvas.height = efxCanvas.height;
  const sCtx = state.filterSourceCanvas.getContext('2d', { willReadFrequently: true });
  sCtx.clearRect(0, 0, efxCanvas.width, efxCanvas.height);
  sCtx.drawImage(mainCanvas, 0, 0, efxCanvas.width, efxCanvas.height);

  efxCtx.clearRect(0, 0, efxCanvas.width, efxCanvas.height);
  efxCtx.drawImage(state.filterSourceCanvas, 0, 0);
  renderConsolidated(state.filterSourceCanvas);
  renderMatrixStrip();
  updateRgbChannels();
  captureTimelineFrame(0);
}

function renderMatrixStrip() {
  const strip = document.getElementById('matrixThumbsStrip');
  strip.replaceChildren();
  const sCtx = state.filterSourceCanvas.getContext('2d', { willReadFrequently: true });
  const baseData = sCtx.getImageData(0, 0, state.filterSourceCanvas.width, state.filterSourceCanvas.height);

  MATRIX_PRESETS.forEach((preset, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = idx === 0 ? 'matrix-thumb-btn active' : 'matrix-thumb-btn';

    const thumb = document.createElement('canvas');
    thumb.width = 82;
    thumb.height = 48;
    const tCtx = thumb.getContext('2d', { willReadFrequently: true });
    tCtx.drawImage(state.filterSourceCanvas, 0, 0, 82, 48);
    const tImg = tCtx.getImageData(0, 0, 82, 48);
    tImg.data.set(applyMatrixPresetToData(tImg.data, preset, [0, 0, 0]));
    tCtx.putImageData(tImg, 0, 0);

    const lbl = document.createElement('span');
    lbl.textContent = preset.name;
    btn.append(thumb, lbl);

    btn.addEventListener('click', () => {
      strip.querySelectorAll('.matrix-thumb-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const modified = new ImageData(
        applyMatrixPresetToData(baseData.data, preset, getExtraRgb()),
        baseData.width,
        baseData.height
      );
      renderEfxCanvas(modified);
      document.getElementById('filterStatusTag').textContent = `Filtro ativo: ${preset.name}`;
      setStatus(`Pre-visualizacao ColorMatrix: ${preset.name}`);
    });

    strip.appendChild(btn);
  });
}

function getExtraRgb() {
  return [
    Number(document.getElementById('fxRedSlider').value || 0),
    Number(document.getElementById('fxGreenSlider').value || 0),
    Number(document.getElementById('fxBlueSlider').value || 0),
  ];
}

function updateSlidersPreview() {
  const [er, eg, eb] = getExtraRgb();
  document.getElementById('fxRedVal').textContent = String(er);
  document.getElementById('fxGreenVal').textContent = String(eg);
  document.getElementById('fxBlueVal').textContent = String(eb);

  const sCtx = state.filterSourceCanvas.getContext('2d', { willReadFrequently: true });
  const base = sCtx.getImageData(0, 0, state.filterSourceCanvas.width, state.filterSourceCanvas.height);
  const modified = new ImageData(
    applyMatrixPresetToData(base.data, MATRIX_PRESETS[0], [er, eg, eb]),
    base.width,
    base.height
  );
  renderEfxCanvas(modified);
  document.getElementById('filterStatusTag').textContent = `Ajuste RGB: +${er} / +${eg} / +${eb}`;
}

function applyHeavyPixelFx(mode) {
  const sCtx = state.filterSourceCanvas.getContext('2d', { willReadFrequently: true });
  const src = sCtx.getImageData(0, 0, state.filterSourceCanvas.width, state.filterSourceCanvas.height);
  const d = new Uint8ClampedArray(src.data);
  const w = src.width;
  const h = src.height;

  if (mode === 'invert') {
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
    document.getElementById('filterStatusTag').textContent = 'Filtro ativo: Inverter (Negativo)';
  } else if (mode === 'sepia') {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    }
    document.getElementById('filterStatusTag').textContent = 'Filtro ativo: Sepia';
  } else if (mode === 'mirror') {
    const half = Math.floor(w / 2);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < half; x += 1) {
        const left = (y * w + x) * 4;
        const right = (y * w + (w - 1 - x)) * 4;
        for (let c = 0; c < 4; c += 1) {
          d[right + c] = d[left + c];
        }
      }
    }
    document.getElementById('filterStatusTag').textContent = 'Filtro ativo: Espelho Horizontal';
  } else if (mode === 'static') {
    for (let i = 0; i < d.length; i += 4) {
      const noise = Math.floor(Math.random() * 140);
      d[i] = noise;
      d[i + 1] = noise;
      d[i + 2] = noise;
    }
    document.getElementById('filterStatusTag').textContent = 'Filtro ativo: Chuvisco';
  } else {
    document.getElementById('filterStatusTag').textContent = 'Filtro ativo: Original';
  }

  renderEfxCanvas(new ImageData(d, w, h));
}

function updateRgbChannels() {
  const configs = [
    ['canvasR', [1, 0, 0]],
    ['canvasG', [0, 1, 0]],
    ['canvasB', [0, 0, 1]],
  ];
  configs.forEach(([id, mask]) => {
    const c = document.getElementById(id);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(efxCanvas, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] *= mask[0];
      d[i + 1] *= mask[1];
      d[i + 2] *= mask[2];
    }
    ctx.putImageData(img, 0, 0);
  });
}

function buildTimelineSlots() {
  const track = document.getElementById('timelineTrack');
  track.replaceChildren();
  for (let i = 0; i < 32; i += 1) {
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = i === state.activeFrame ? 'frame-slot active' : 'frame-slot';
    slot.dataset.frameIndex = String(i);
    const thumb = document.createElement('canvas');
    thumb.width = 56;
    thumb.height = 34;
    const lbl = document.createElement('span');
    lbl.textContent = `#${i + 1}`;
    slot.append(thumb, lbl);
    slot.addEventListener('click', () => {
      state.activeFrame = i;
      document.querySelectorAll('.frame-slot').forEach((s, idx) => s.classList.toggle('active', idx === i));
      document.getElementById('timelineCounter').textContent = `Quadro ${i + 1} / 32`;
      if (state.frames[i]) {
        renderConsolidated(state.frames[i]);
      }
    });
    track.appendChild(slot);
  }
}

function captureTimelineFrame(index = state.activeFrame) {
  const off = document.createElement('canvas');
  off.width = consolidatedCanvas.width;
  off.height = consolidatedCanvas.height;
  off.getContext('2d', { willReadFrequently: true }).drawImage(consolidatedCanvas, 0, 0, off.width, off.height);
  state.frames[index] = off;

  const slot = document.querySelector(`.frame-slot[data-frame-index="${index}"] canvas`);
  if (slot) {
    const tCtx = slot.getContext('2d', { willReadFrequently: true });
    tCtx.clearRect(0, 0, slot.width, slot.height);
    tCtx.drawImage(off, 0, 0, slot.width, slot.height);
  }
}

function downloadCanvasPng(canvas, filename) {
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = filename;
  a.click();
  state.dirty = false;
  document.getElementById('dirtyDot').hidden = true;
  setStatus(`Arquivo exportado: ${filename}`);
}

function wireEvents() {
  document.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('btnShowSplash').addEventListener('click', () => switchView('splash'));
  document.getElementById('btnToggleZoom').addEventListener('click', () => {
    document.getElementById('spfeWindow').classList.toggle('expanded');
  });
  document.getElementById('btnToggleHelp').addEventListener('click', () => {
    document.getElementById('helpModal').hidden = false;
  });
  document.getElementById('btnCloseHelpModal').addEventListener('click', () => {
    document.getElementById('helpModal').hidden = true;
  });
  document.getElementById('btnOkHelpModal').addEventListener('click', () => {
    document.getElementById('helpModal').hidden = true;
  });

  document.getElementById('btnEnterEditor').addEventListener('click', () => switchView('editor'));
  document.getElementById('btnSplashDemo').addEventListener('click', () => loadSampleArtwork(true));
  document.getElementById('btnSplashNew').addEventListener('click', () => {
    switchView('editor');
    document.getElementById('newProjectModal').hidden = false;
  });

  document.getElementById('btnNewProject').addEventListener('click', () => {
    document.getElementById('newProjectModal').hidden = false;
  });
  document.getElementById('btnCloseNewModal').addEventListener('click', () => {
    document.getElementById('newProjectModal').hidden = true;
  });
  document.getElementById('btnCancelNewModal').addEventListener('click', () => {
    document.getElementById('newProjectModal').hidden = true;
  });

  document.getElementById('newProjPreset').addEventListener('change', (e) => {
    const [w, h] = e.target.value.split('x').map(Number);
    document.getElementById('newProjW').value = String(w);
    document.getElementById('newProjH').value = String(h);
  });
  document.getElementById('newProjAlpha').addEventListener('input', (e) => {
    document.getElementById('newAlphaVal').textContent = e.target.value;
  });
  document.getElementById('btnConfirmNewModal').addEventListener('click', () => {
    const w = Math.max(100, Math.min(2400, Number(document.getElementById('newProjW').value) || 720));
    const h = Math.max(100, Math.min(1600, Number(document.getElementById('newProjH').value) || 450));
    const bg = document.getElementById('newProjBg').value;
    const alpha = Number(document.getElementById('newProjAlpha').value);
    const name = document.getElementById('newProjName').value.trim() || 'arte-spfe';
    initBlankCanvas(w, h, bg, alpha, name);
    document.getElementById('newProjectModal').hidden = true;
    setStatus(`Novo projeto criado: ${name} (${w} x ${h})`);
  });

  document.getElementById('fileInputEditor').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      mainCanvas.width = Math.min(1200, img.naturalWidth);
      mainCanvas.height = Math.min(800, img.naturalHeight);
      mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
      mainCtx.drawImage(img, 0, 0, mainCanvas.width, mainCanvas.height);
      URL.revokeObjectURL(url);
      state.dirty = true;
      document.getElementById('dirtyDot').hidden = false;
      updateMiniPreview();
    };
    img.src = url;
  });

  const toolsDropdown = document.getElementById('toolsDropdown');
  document.getElementById('btnToolsMenu').addEventListener('click', () => {
    toolsDropdown.hidden = !toolsDropdown.hidden;
  });
  document.getElementById('optTogglePreview').addEventListener('click', () => {
    const card = document.getElementById('miniPreviewCard');
    card.hidden = !card.hidden;
    updateMiniPreview();
    toolsDropdown.hidden = true;
  });
  document.getElementById('btnClosePreview').addEventListener('click', () => {
    document.getElementById('miniPreviewCard').hidden = true;
  });
  document.getElementById('optLoadSplashSample').addEventListener('click', () => {
    loadSampleArtwork(false);
    toolsDropdown.hidden = true;
  });
  document.getElementById('optOpenFilters').addEventListener('click', () => {
    toolsDropdown.hidden = true;
    switchView('filters');
  });
  document.getElementById('optClearCanvas').addEventListener('click', () => {
    mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    updateMiniPreview();
    toolsDropdown.hidden = true;
  });

  document.getElementById('btnGoFilters').addEventListener('click', () => switchView('filters'));
  document.getElementById('btnBackEditor').addEventListener('click', () => switchView('editor'));
  document.getElementById('btnSavePng').addEventListener('click', () => downloadCanvasPng(mainCanvas, `${state.projectName}.png`));
  document.getElementById('btnSaveFilterPng').addEventListener('click', () => downloadCanvasPng(consolidatedCanvas, `${state.projectName}-filtro.png`));

  const setTool = (tool, btnId, msg) => {
    state.tool = tool;
    document.querySelectorAll('.left-dock .dock-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById(btnId).classList.add('active');
    setStatus(msg);
  };
  document.getElementById('toolBrushBtn').addEventListener('click', () => setTool('brush', 'toolBrushBtn', 'Pincel ativo'));
  document.getElementById('toolEyedropperBtn').addEventListener('click', () => setTool('eyedropper', 'toolEyedropperBtn', 'Conta-gotas ativo (clique no canvas)'));
  document.getElementById('toolEraserBtn').addEventListener('click', () => setTool('eraser', 'toolEraserBtn', 'Borracha ativa'));
  document.getElementById('toolClearBtn').addEventListener('click', () => {
    mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    updateMiniPreview();
    setStatus('Canvas limpo');
  });

  document.getElementById('brushSizeSlider').addEventListener('input', (e) => {
    state.brushSize = Number(e.target.value);
    document.getElementById('brushSizeVal').textContent = e.target.value;
  });

  document.querySelectorAll('.fx-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.brushEffect = btn.dataset.brush;
      document.querySelectorAll('.fx-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('brushEffectLabel').textContent = `Efeito atual: ${BRUSH_NAMES[state.brushEffect]}`;
    });
  });

  document.getElementById('tabPaletteBtn').addEventListener('click', () => {
    document.getElementById('tabPaletteBtn').classList.add('active');
    document.getElementById('tab3dtBtn').classList.remove('active');
    document.getElementById('palettePane').hidden = false;
    document.getElementById('spherePane').hidden = true;
  });
  document.getElementById('tab3dtBtn').addEventListener('click', () => {
    document.getElementById('tab3dtBtn').classList.add('active');
    document.getElementById('tabPaletteBtn').classList.remove('active');
    document.getElementById('spherePane').hidden = false;
    document.getElementById('palettePane').hidden = true;
  });

  document.querySelectorAll('.chip[data-palette]').forEach((btn) => {
    btn.addEventListener('click', () => loadPalette(btn.dataset.palette));
  });

  paletteCanvas.addEventListener('click', (evt) => {
    const pt = getCanvasPoint(paletteCanvas, evt);
    const px = paletteCtx.getImageData(pt.x, pt.y, 1, 1).data;
    if (px[3] === 0) return;
    state.prevHex = rgbHex(state.rgba.r, state.rgba.g, state.rgba.b);
    state.rgba = { ...state.rgba, r: px[0], g: px[1], b: px[2] };
    updateColorUI();
    setStatus(`Cor selecionada: RGB(${px[0]}, ${px[1]}, ${px[2]})`);
  });

  document.querySelectorAll('.sq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hex = btn.dataset.quick;
      state.prevHex = rgbHex(state.rgba.r, state.rgba.g, state.rgba.b);
      state.rgba = {
        ...state.rgba,
        r: parseInt(hex.slice(1, 3), 16),
        g: parseInt(hex.slice(3, 5), 16),
        b: parseInt(hex.slice(5, 7), 16),
      };
      updateColorUI();
    });
  });

  ['A', 'R', 'G', 'B'].forEach((ch) => {
    document.getElementById(`slider${ch}`).addEventListener('input', (e) => {
      state.rgba[ch.toLowerCase()] = Number(e.target.value);
      updateColorUI();
    });
  });

  mainCanvas.addEventListener('pointerdown', handleCanvasDown);
  mainCanvas.addEventListener('pointermove', handleCanvasMove);
  window.addEventListener('pointerup', handleCanvasUp);

  document.getElementById('btnFxInvert').addEventListener('click', () => applyHeavyPixelFx('invert'));
  document.getElementById('btnFxSepia').addEventListener('click', () => applyHeavyPixelFx('sepia'));
  document.getElementById('btnFxMirror').addEventListener('click', () => applyHeavyPixelFx('mirror'));
  document.getElementById('btnFxStatic').addEventListener('click', () => applyHeavyPixelFx('static'));
  document.getElementById('btnFxReset').addEventListener('click', () => applyHeavyPixelFx('original'));
  document.getElementById('btnFxRgbSplit').addEventListener('click', () => {
    updateRgbChannels();
    setStatus('Canais RGB separados em ImgRR, ImgGG e ImgBB');
  });

  ['fxRedSlider', 'fxGreenSlider', 'fxBlueSlider'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateSlidersPreview);
  });

  document.getElementById('btnApplyFx').addEventListener('click', () => {
    renderConsolidated(efxCanvas);
    const sCtx = state.filterSourceCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(efxCanvas, 0, 0, state.filterSourceCanvas.width, state.filterSourceCanvas.height);
    updateRgbChannels();
    captureTimelineFrame(state.activeFrame);
    setStatus('FX aplicado no resultado consolidado e capturado na timeline');
  });

  document.getElementById('btnToggleHeavyFx').addEventListener('click', () => {
    const col = document.getElementById('heavyFxCol');
    col.hidden = !col.hidden;
  });
  document.getElementById('btnOpenMatrixPanel').addEventListener('click', () => {
    renderMatrixStrip();
    setStatus('Matrizes ColorMatrix 5x5 atualizadas');
  });

  document.getElementById('btnAddFrame').addEventListener('click', () => {
    state.activeFrame = (state.activeFrame + 1) % 32;
    captureTimelineFrame(state.activeFrame);
    document.querySelectorAll('.frame-slot').forEach((s, idx) => s.classList.toggle('active', idx === state.activeFrame));
    document.getElementById('timelineCounter').textContent = `Quadro ${state.activeFrame + 1} / 32`;
  });

  document.getElementById('btnPlayTimeline').addEventListener('click', () => {
    if (state.playTimer) clearInterval(state.playTimer);
    document.getElementById('timelinePlaybackChip').textContent = 'Reproduzindo...';
    state.playTimer = setInterval(() => {
      const filled = state.frames.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
      if (!filled.length) return;
      const curPos = filled.indexOf(state.activeFrame);
      const nextIdx = filled[(curPos + 1) % filled.length];
      state.activeFrame = nextIdx;
      renderConsolidated(state.frames[nextIdx]);
      document.querySelectorAll('.frame-slot').forEach((s, idx) => s.classList.toggle('active', idx === nextIdx));
      document.getElementById('timelineCounter').textContent = `Quadro ${nextIdx + 1} / 32`;
    }, 320);
  });

  document.getElementById('btnPauseTimeline').addEventListener('click', () => {
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    document.getElementById('timelinePlaybackChip').textContent = 'Parado';
  });
}

function boot() {
  initBlankCanvas(720, 450, '#121418', 255, 'arte-spfe');
  loadSampleArtwork(false);
  loadPalette('todas');
  buildTimelineSlots();
  updateColorUI();
  wireEvents();
  switchView('splash');
}

document.addEventListener('DOMContentLoaded', boot);
