/**
 * CC-LuaFrameForm — Main Application Logic
 * NetBeans Matisse-style GUI Designer for Minecraft ComputerCraft (CC: Tweaked).
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'cc_lua_frame_form_v1';

  // ---------------- Application State ----------------
  const state = {
    form: {
      name: 'ReactorControlForm',
      title: 'Reactor Control',
      preset: 'computer',
      target: 'term', // 'term' | 'monitor'
      monitorSide: 'auto',
      textScale: 1,
      width: 51,
      height: 19,
      bgColor: 'black',
      updateEnabled: true,
      updateInterval: 5,
      events: {
        onInit: '',
        onUpdate: ''
      }
    },
    widgets: [],
    selectedId: null, // null means Form is selected
    mode: 'design',   // 'design' | 'source' | 'preview'
    inspectorTab: 'properties', // 'properties' | 'events'
    showGrid: true,
    snapGuides: true,
    cellW: 14,
    history: [],
    historyIndex: -1,
    nextId: 1,
    previewState: null,
    previewTimerId: null
  };

  // ---------------- DOM References ----------------
  const dom = {
    presetSelect: document.getElementById('presetSelect'),
    sizeBadge: document.getElementById('sizeBadge'),
    btnNewBlank: document.getElementById('btnNewBlank'),
    btnLoadDemo: document.getElementById('btnLoadDemo'),
    btnImportJson: document.getElementById('btnImportJson'),
    btnExportJson: document.getElementById('btnExportJson'),
    fileImportInput: document.getElementById('fileImportInput'),
    btnCopyLua: document.getElementById('btnCopyLua'),
    btnDownloadLua: document.getElementById('btnDownloadLua'),
    btnCopyLuaSource: document.getElementById('btnCopyLuaSource'),
    btnDownloadLuaSource: document.getElementById('btnDownloadLuaSource'),
    btnUndo: document.getElementById('btnUndo'),
    btnRedo: document.getElementById('btnRedo'),
    btnDuplicate: document.getElementById('btnDuplicate'),
    btnBringFront: document.getElementById('btnBringFront'),
    btnSendBack: document.getElementById('btnSendBack'),
    btnDelete: document.getElementById('btnDelete'),
    chkShowGrid: document.getElementById('chkShowGrid'),
    chkSnapGuides: document.getElementById('chkSnapGuides'),
    zoomRange: document.getElementById('zoomRange'),
    zoomLabel: document.getElementById('zoomLabel'),

    componentCount: document.getElementById('componentCount'),
    btnSelectForm: document.getElementById('btnSelectForm'),
    navigatorTree: document.getElementById('navigatorTree'),

    editorFileName: document.getElementById('editorFileName'),
    modeTabs: document.querySelectorAll('.mode-tab'),
    paneDesign: document.getElementById('paneDesign'),
    paneSource: document.getElementById('paneSource'),
    panePreview: document.getElementById('panePreview'),

    rulerTop: document.getElementById('rulerTop'),
    rulerLeft: document.getElementById('rulerLeft'),
    ccStage: document.getElementById('ccStage'),
    ccGridOverlay: document.getElementById('ccGridOverlay'),
    ccWidgetsLayer: document.getElementById('ccWidgetsLayer'),
    ccGuidesLayer: document.getElementById('ccGuidesLayer'),
    ccCoordHud: document.getElementById('ccCoordHud'),

    sourceStats: document.getElementById('sourceStats'),
    sourceGutter: document.getElementById('sourceGutter'),
    sourceCode: document.getElementById('sourceCode'),

    previewBezelTitle: document.getElementById('previewBezelTitle'),
    previewTimerBadge: document.getElementById('previewTimerBadge'),
    btnTriggerTick: document.getElementById('btnTriggerTick'),
    ccPreviewStage: document.getElementById('ccPreviewStage'),
    previewLog: document.getElementById('previewLog'),
    btnResetPreview: document.getElementById('btnResetPreview'),
    btnClearLog: document.getElementById('btnClearLog'),

    paletteContainer: document.getElementById('paletteContainer'),
    inspectorTabs: document.querySelectorAll('[data-inspector]'),
    inspectorTargetLabel: document.getElementById('inspectorTargetLabel'),
    inspectorBody: document.getElementById('inspectorBody'),

    statusMessage: document.getElementById('statusMessage'),
    statusSelection: document.getElementById('statusSelection'),
    statusCursor: document.getElementById('statusCursor'),
    statusTarget: document.getElementById('statusTarget'),
    toast: document.getElementById('toast')
  };

  // ---------------- Utilities ----------------
  let toastTimer = null;
  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 2200);
  }

  function setStatus(msg) {
    dom.statusMessage.textContent = msg;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getCellH() {
    return Math.round(state.cellW * 1.5);
  }

  function getSelectedWidget() {
    return state.widgets.find(w => w.id === state.selectedId) || null;
  }

  function generateUniqueName(type) {
    const def = WIDGET_DEFS[type];
    const prefix = def ? def.prefix : 'cmp';
    const existing = new Set(state.widgets.map(w => w.name));
    let n = 1;
    while (existing.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  }

  function nextZIndex() {
    return state.widgets.reduce((m, w) => Math.max(m, w.zIndex || 0), 0) + 1;
  }

  function createWidget(type, x, y, overrides = {}) {
    const def = WIDGET_DEFS[type];
    if (!def) return null;
    const w = overrides.width ?? def.defaults.width;
    const h = def.fixedH ?? (overrides.height ?? def.defaults.height);
    const clampedW = clamp(w, def.minW, state.form.width);
    const clampedH = clamp(h, def.minH, state.form.height);
    const clampedX = clamp(x, 1, Math.max(1, state.form.width - clampedW + 1));
    const clampedY = clamp(y, 1, Math.max(1, state.form.height - clampedH + 1));

    const id = 'w_' + (state.nextId++);
    return {
      ...deepClone(def.defaults),
      ...deepClone(overrides),
      id,
      type,
      name: overrides.name || generateUniqueName(type),
      x: clampedX,
      y: clampedY,
      width: clampedW,
      height: clampedH,
      zIndex: overrides.zIndex ?? nextZIndex(),
      events: deepClone(overrides.events || {})
    };
  }

  // ---------------- History (Undo / Redo) ----------------
  function pushHistory(saveStorage = true) {
    const snapshot = deepClone({
      form: state.form,
      widgets: state.widgets,
      selectedId: state.selectedId,
      nextId: state.nextId
    });
    state.history = state.history.slice(0, state.historyIndex + 1);
    state.history.push(snapshot);
    if (state.history.length > 60) {
      state.history.shift();
    } else {
      state.historyIndex++;
    }
    updateUndoRedoButtons();
    if (saveStorage) saveToLocalStorage();
  }

  function applySnapshot(snap) {
    state.form = deepClone(snap.form);
    state.widgets = deepClone(snap.widgets);
    state.selectedId = snap.selectedId;
    state.nextId = snap.nextId;
    saveToLocalStorage();
    renderAll();
  }

  function undo() {
    if (state.historyIndex <= 0) return;
    state.historyIndex--;
    applySnapshot(state.history[state.historyIndex]);
    updateUndoRedoButtons();
    setStatus('Undid last action.');
  }

  function redo() {
    if (state.historyIndex >= state.history.length - 1) return;
    state.historyIndex++;
    applySnapshot(state.history[state.historyIndex]);
    updateUndoRedoButtons();
    setStatus('Redid action.');
  }

  function updateUndoRedoButtons() {
    dom.btnUndo.disabled = state.historyIndex <= 0;
    dom.btnRedo.disabled = state.historyIndex >= state.history.length - 1;
  }

  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        form: state.form,
        widgets: state.widgets,
        nextId: state.nextId
      }));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.form || !Array.isArray(parsed.widgets)) return false;
      state.form = {
        ...state.form,
        ...parsed.form,
        updateEnabled: parsed.form.updateEnabled ?? false,
        updateInterval: parsed.form.updateInterval ?? 5,
        events: {
          onInit: '',
          onUpdate: '',
          ...(parsed.form.events || {})
        }
      };
      state.widgets = parsed.widgets;
      state.nextId = parsed.nextId || (state.widgets.length + 1);
      state.selectedId = null;
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------------- Sample Starter Form ----------------
  function loadDemoForm() {
    state.form = {
      name: 'ReactorControlForm',
      title: 'Reactor Control',
      preset: 'computer',
      target: 'term',
      monitorSide: 'auto',
      textScale: 1,
      width: 51,
      height: 19,
      bgColor: 'black',
      updateEnabled: true,
      updateInterval: 5,
      events: {
        onInit: '-- Runs once on startup\n-- reactor = peripheral.find("BigReactors-Reactor")',
        onUpdate: '-- Runs every 5s; screen redraws automatically after\nlocal pct = math.random(60, 100)\nform.byName.prgEnergy.value = pct\nform.byName.lblEnergy.text = "Energy Storage: " .. pct .. "%"'
      }
    };
    state.nextId = 1;
    state.widgets = [];

    const add = (type, x, y, opts) => {
      const w = createWidget(type, x, y, opts);
      if (w) state.widgets.push(w);
    };

    add('window', 1, 1, {
      name: 'frmMain',
      width: 51, height: 19,
      title: 'CC-Tweaked Base Reactor Control v1.0',
      bgColor: 'black', fgColor: 'white', accentColor: 'blue', titleFgColor: 'white',
      showClose: true,
      events: { onClose: 'ReactorControlForm.running = false' }
    });
    add('panel', 2, 3, {
      name: 'pnlTelemetry',
      width: 28, height: 10,
      title: 'Telemetry',
      bgColor: 'gray', fgColor: 'yellow', borderColor: 'lightGray', border: 'single', showTitle: true
    });
    add('label', 4, 5, {
      name: 'lblEnergy',
      width: 24, text: 'Energy Storage:', align: 'left', bgColor: 'gray', fgColor: 'white'
    });
    add('progressbar', 4, 6, {
      name: 'prgEnergy',
      width: 24, height: 1, min: 0, max: 100, value: 78, showPercent: true,
      bgColor: 'black', accentColor: 'lime', fgColor: 'white'
    });
    add('label', 4, 8, {
      name: 'lblRods',
      width: 24, text: 'Control Rod Insertion:', align: 'left', bgColor: 'gray', fgColor: 'white'
    });
    add('slider', 4, 9, {
      name: 'sldRods',
      width: 24, min: 0, max: 100, value: 45,
      bgColor: 'black', accentColor: 'cyan', fgColor: 'white',
      events: { onChange: '-- reactor.setAllControlRodLevels(value)' }
    });
    add('checkbox', 4, 11, {
      name: 'chkAutoCool',
      width: 22, text: 'Auto Coolant Pump', checked: true,
      bgColor: 'gray', fgColor: 'white', accentColor: 'lime',
      events: { onChange: 'redstone.setOutput("left", value)' }
    });
    add('panel', 31, 3, {
      name: 'pnlUnits',
      width: 19, height: 10,
      title: 'Units',
      bgColor: 'gray', fgColor: 'lightBlue', borderColor: 'lightGray', border: 'single', showTitle: true
    });
    add('listbox', 32, 5, {
      name: 'lstUnits',
      width: 17, height: 7,
      items: 'Reactor Core #1\nReactor Core #2\nSteam Turbine A\nSteam Turbine B\nBattery Matrix',
      selectedIndex: 1,
      bgColor: 'black', fgColor: 'white', accentColor: 'lightBlue', selectedFgColor: 'black',
      events: { onChange: '-- selected unit: value' }
    });
    add('textfield', 2, 14, {
      name: 'txtCommand',
      width: 28, text: '', placeholder: 'Command or note...',
      bgColor: 'white', fgColor: 'black', placeholderColor: 'lightGray',
      events: { onSubmit: '-- run command: self.text' }
    });
    add('toggle', 31, 14, {
      name: 'tglReactor',
      width: 19, height: 3,
      text: 'REACTOR: OFF', onText: 'REACTOR: ON', checked: true,
      bgColor: 'red', fgColor: 'white', activeBgColor: 'green', activeFgColor: 'white',
      events: { onChange: 'redstone.setOutput("back", value)' }
    });
    add('button', 2, 16, {
      name: 'btnScram',
      width: 13, height: 3,
      text: 'SCRAM', align: 'center',
      bgColor: 'red', fgColor: 'white', activeBgColor: 'orange',
      events: { onClick: 'redstone.setOutput("back", false)' }
    });
    add('button', 17, 16, {
      name: 'btnRefresh',
      width: 13, height: 3,
      text: 'Refresh', align: 'center',
      bgColor: 'blue', fgColor: 'white', activeBgColor: 'lightBlue',
      events: { onClick: '-- refresh sensor values' }
    });

    state.selectedId = null;
    pushHistory();
    renderAll();
    setStatus('Loaded sample Reactor Control form.');
  }

  function createBlankForm() {
    state.form = {
      name: 'MainForm',
      title: 'My ComputerCraft App',
      preset: 'computer',
      target: 'term',
      monitorSide: 'auto',
      textScale: 1,
      width: 51,
      height: 19,
      bgColor: 'black',
      updateEnabled: false,
      updateInterval: 5,
      events: {
        onInit: '',
        onUpdate: ''
      }
    };
    state.widgets = [];
    state.nextId = 1;
    state.selectedId = null;
    pushHistory();
    renderAll();
    setStatus('Created a new blank form.');
  }

  // ---------------- Character-Cell Accurate Widget Renderer ----------------
  /**
   * Builds a 2D array [row][col] = { ch, bg, fg } representing exact ComputerCraft output.
   */
  function buildWidgetCellMatrix(w, runtimeCtx = null) {
    const W = Math.max(1, w.width);
    const H = Math.max(1, w.height);
    const defaultBg = getColorHex(w.bgColor);
    const defaultFg = getColorHex(w.fgColor);

    const grid = Array.from({ length: H }, () =>
      Array.from({ length: W }, () => ({ ch: ' ', bg: defaultBg, fg: defaultFg }))
    );

    const fill = (x, y, rw, rh, bg, fg, ch = ' ') => {
      for (let dy = 0; dy < rh; dy++) {
        const py = y + dy;
        if (py < 0 || py >= H) continue;
        for (let dx = 0; dx < rw; dx++) {
          const px = x + dx;
          if (px < 0 || px >= W) continue;
          grid[py][px] = { ch, bg, fg };
        }
      }
    };

    const write = (x, y, text, bg, fg) => {
      if (y < 0 || y >= H) return;
      const str = String(text ?? '');
      for (let i = 0; i < str.length; i++) {
        const px = x + i;
        if (px >= 0 && px < W) {
          grid[y][px] = { ch: str[i], bg, fg };
        }
      }
    };

    const writeAligned = (x, y, width, text, align, bg, fg) => {
      const s = String(text ?? '').slice(0, width);
      let ox = x;
      if (align === 'center') ox = x + Math.floor((width - s.length) / 2);
      else if (align === 'right') ox = x + (width - s.length);
      write(ox, y, s, bg, fg);
    };

    switch (w.type) {
      case 'panel': {
        const borderCol = getColorHex(w.borderColor);
        if (w.border === 'single' && W >= 2 && H >= 2) {
          write(0, 0, '+' + '-'.repeat(W - 2) + '+', defaultBg, borderCol);
          write(0, H - 1, '+' + '-'.repeat(W - 2) + '+', defaultBg, borderCol);
          for (let dy = 1; dy < H - 1; dy++) {
            write(0, dy, '|', defaultBg, borderCol);
            write(W - 1, dy, '|', defaultBg, borderCol);
          }
        }
        if (w.showTitle && w.title) {
          const t = ' ' + String(w.title).slice(0, Math.max(0, W - 4)) + ' ';
          write(2, 0, t, defaultBg, defaultFg);
        }
        break;
      }

      case 'window': {
        const barBg = getColorHex(w.accentColor);
        const barFg = getColorHex(w.titleFgColor);
        fill(0, 0, W, 1, barBg, barFg, ' ');
        const maxTitle = w.showClose ? Math.max(0, W - 4) : Math.max(0, W - 2);
        write(1, 0, String(w.title || '').slice(0, maxTitle), barBg, barFg);
        if (w.showClose && W >= 4) {
          write(W - 3, 0, ' X ', getColorHex('red'), getColorHex('white'));
        }
        break;
      }

      case 'hline': {
        const ch = (w.char || '-').slice(0, 1) || '-';
        fill(0, 0, W, 1, defaultBg, defaultFg, ch);
        break;
      }

      case 'label': {
        writeAligned(0, 0, W, w.text, w.align || 'left', defaultBg, defaultFg);
        break;
      }

      case 'button': {
        const bg = w._pressed ? getColorHex(w.activeBgColor) : defaultBg;
        fill(0, 0, W, H, bg, defaultFg, ' ');
        const midY = Math.floor((H - 1) / 2);
        writeAligned(0, midY, W, w.text, w.align || 'center', bg, defaultFg);
        break;
      }

      case 'toggle': {
        const bg = w.checked ? getColorHex(w.activeBgColor) : defaultBg;
        const fg = w.checked ? getColorHex(w.activeFgColor) : defaultFg;
        const txt = w.checked ? w.onText : w.text;
        fill(0, 0, W, H, bg, fg, ' ');
        const midY = Math.floor((H - 1) / 2);
        writeAligned(0, midY, W, txt, 'center', bg, fg);
        break;
      }

      case 'checkbox': {
        const boxFg = w.checked ? getColorHex(w.accentColor) : defaultFg;
        write(0, 0, w.checked ? '[X]' : '[ ]', defaultBg, boxFg);
        write(3, 0, ' ' + String(w.text || '').slice(0, Math.max(0, W - 4)), defaultBg, defaultFg);
        break;
      }

      case 'textfield': {
        const focused = runtimeCtx && runtimeCtx.focusedId === w.id;
        const txt = String(w.text || '');
        if (txt.length === 0 && !focused) {
          write(0, 0, String(w.placeholder || '').slice(0, W), defaultBg, getColorHex(w.placeholderColor));
        } else {
          let display = focused ? txt + '_' : txt;
          if (display.length > W) display = display.slice(display.length - W);
          write(0, 0, display, defaultBg, defaultFg);
        }
        break;
      }

      case 'slider': {
        const min = Number(w.min) || 0;
        const max = Number(w.max) || 100;
        const val = clamp(Number(w.value) || 0, min, max);
        const ratio = (val - min) / Math.max(1, max - min);
        const fillW = Math.round(ratio * W);
        const accent = getColorHex(w.accentColor);
        fill(0, 0, W, 1, defaultBg, defaultFg, '-');
        if (fillW > 0) fill(0, 0, fillW, 1, accent, defaultFg, '=');
        const knobX = clamp(fillW - 1, 0, W - 1);
        write(knobX, 0, '|', defaultFg, defaultBg);
        break;
      }

      case 'progressbar': {
        const min = Number(w.min) || 0;
        const max = Number(w.max) || 100;
        const val = clamp(Number(w.value) || 0, min, max);
        const ratio = (val - min) / Math.max(1, max - min);
        const fillW = Math.round(ratio * W);
        const accent = getColorHex(w.accentColor);
        if (fillW > 0) fill(0, 0, fillW, H, accent, defaultFg, ' ');
        if (w.showPercent) {
          const pct = Math.round(ratio * 100) + '%';
          const midY = Math.floor((H - 1) / 2);
          const startX = Math.floor((W - pct.length) / 2);
          for (let i = 0; i < pct.length; i++) {
            const px = startX + i;
            if (px >= 0 && px < W) {
              const inFill = px < fillW;
              grid[midY][px] = { ch: pct[i], bg: inFill ? accent : defaultBg, fg: defaultFg };
            }
          }
        }
        break;
      }

      case 'listbox': {
        const items = String(w.items || '').split('\n');
        const selBg = getColorHex(w.accentColor);
        const selFg = getColorHex(w.selectedFgColor);
        for (let i = 0; i < Math.min(items.length, H); i++) {
          const isSel = (i + 1) === Number(w.selectedIndex);
          const bg = isSel ? selBg : defaultBg;
          const fg = isSel ? selFg : defaultFg;
          fill(0, i, W, 1, bg, fg, ' ');
          write(1, i, items[i].slice(0, Math.max(0, W - 1)), bg, fg);
        }
        break;
      }

      case 'textarea': {
        const lines = String(w.text || '').split('\n');
        for (let i = 0; i < Math.min(lines.length, H); i++) {
          write(0, i, lines[i].slice(0, W), defaultBg, defaultFg);
        }
        break;
      }
    }

    return grid;
  }

  function createWidgetSurfaceDOM(w, runtimeCtx = null) {
    const surface = document.createElement('div');
    surface.className = 'cc-widget-surface';
    const matrix = buildWidgetCellMatrix(w, runtimeCtx);
    const frag = document.createDocumentFragment();
    for (let r = 0; r < matrix.length; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'cc-row';
      const row = matrix[r];
      for (let c = 0; c < row.length; c++) {
        const cell = document.createElement('span');
        cell.className = 'cc-cell';
        cell.style.backgroundColor = row[c].bg;
        cell.style.color = row[c].fg;
        cell.textContent = row[c].ch === ' ' ? '\u00A0' : row[c].ch;
        rowEl.appendChild(cell);
      }
      frag.appendChild(rowEl);
    }
    surface.appendChild(frag);
    return surface;
  }

  // ---------------- Render Palette ----------------
  function renderPalette() {
    dom.paletteContainer.innerHTML = '';
    for (const cat of WIDGET_CATEGORIES) {
      const section = document.createElement('div');
      section.className = 'palette-category';

      const title = document.createElement('div');
      title.className = 'palette-cat-title';
      title.textContent = cat.label;
      section.appendChild(title);

      const grid = document.createElement('div');
      grid.className = 'palette-grid';

      Object.values(WIDGET_DEFS)
        .filter(d => d.category === cat.id)
        .forEach(def => {
          const item = document.createElement('div');
          item.className = 'palette-item';
          item.draggable = true;
          item.title = `${def.label} (${def.swingAlias}) — Drag onto canvas or click to add`;
          item.innerHTML = `
            <span class="palette-icon">${def.icon}</span>
            <div class="palette-text">
              <div class="palette-label">${def.label}</div>
              <div class="palette-sub">${def.swingAlias}</div>
            </div>
          `;

          item.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/cc-widget-type', def.type);
            e.dataTransfer.effectAllowed = 'copy';
          });

          item.addEventListener('click', () => {
            if (state.mode !== 'design') switchMode('design');
            const x = Math.max(1, Math.floor((state.form.width - def.defaults.width) / 2) + 1);
            const y = Math.max(1, Math.floor((state.form.height - (def.fixedH || def.defaults.height)) / 2) + 1);
            const w = createWidget(def.type, x, y);
            if (!w) return;
            state.widgets.push(w);
            state.selectedId = w.id;
            pushHistory();
            renderAll();
            setStatus(`Added ${w.name} (${def.label}) at (${w.x}, ${w.y}).`);
          });

          grid.appendChild(item);
        });

      section.appendChild(grid);
      dom.paletteContainer.appendChild(section);
    }
  }

  // ---------------- Render Rulers & Stage Dimensions ----------------
  function applyStageSize() {
    const cellW = state.cellW;
    const cellH = getCellH();
    document.documentElement.style.setProperty('--cc-cell-w', `${cellW}px`);
    document.documentElement.style.setProperty('--cc-cell-h', `${cellH}px`);

    const stageW = state.form.width * cellW;
    const stageH = state.form.height * cellH;
    const bgHex = getColorHex(state.form.bgColor);

    dom.ccStage.style.width = `${stageW}px`;
    dom.ccStage.style.height = `${stageH}px`;
    dom.ccStage.style.backgroundColor = bgHex;

    dom.ccGridOverlay.classList.toggle('hidden', !state.showGrid);

    // Top Ruler (1..width)
    dom.rulerTop.style.width = `${stageW}px`;
    dom.rulerTop.innerHTML = '';
    for (let x = 1; x <= state.form.width; x++) {
      const tick = document.createElement('span');
      const major = x === 1 || x % 5 === 0 || x === state.form.width;
      tick.className = 'r-tick' + (major ? ' major' : '');
      tick.textContent = major ? String(x) : '·';
      dom.rulerTop.appendChild(tick);
    }

    // Left Ruler (1..height)
    dom.rulerLeft.style.height = `${stageH}px`;
    dom.rulerLeft.innerHTML = '';
    for (let y = 1; y <= state.form.height; y++) {
      const tick = document.createElement('span');
      const major = y === 1 || y % 5 === 0 || y === state.form.height;
      tick.className = 'r-tick' + (major ? ' major' : '');
      tick.textContent = major ? String(y) : '·';
      dom.rulerLeft.appendChild(tick);
    }

    dom.sizeBadge.textContent = `${state.form.width} × ${state.form.height}`;
    dom.editorFileName.textContent = `${sanitizeLuaIdentifier(state.form.name, 'MainForm')}.lua`;
    dom.statusTarget.textContent = `Target: ${state.form.target} (${state.form.width}×${state.form.height})`;
    dom.zoomLabel.textContent = `${cellW}px`;
  }

  // ---------------- Render Design Canvas Widgets ----------------
  function renderDesignCanvas() {
    applyStageSize();
    dom.ccWidgetsLayer.innerHTML = '';

    const cellW = state.cellW;
    const cellH = getCellH();
    const sorted = [...state.widgets].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

    for (const w of sorted) {
      const el = document.createElement('div');
      el.className = 'cc-widget' + (w.id === state.selectedId ? ' selected' : '');
      el.dataset.id = w.id;
      el.style.left = `${(w.x - 1) * cellW}px`;
      el.style.top = `${(w.y - 1) * cellH}px`;
      el.style.width = `${w.width * cellW}px`;
      el.style.height = `${w.height * cellH}px`;
      el.style.zIndex = String(w.zIndex || 1);

      el.appendChild(createWidgetSurfaceDOM(w));

      if (w.id === state.selectedId) {
        const def = WIDGET_DEFS[w.type];
        const handles = def && def.fixedH
          ? ['w', 'e']
          : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
        for (const dir of handles) {
          const h = document.createElement('div');
          h.className = `resize-handle ${dir}`;
          h.dataset.dir = dir;
          h.addEventListener('mousedown', e => startResize(e, w, dir));
          el.appendChild(h);
        }
      }

      el.addEventListener('mousedown', e => {
        if (e.target.classList.contains('resize-handle')) return;
        e.stopPropagation();
        if (state.selectedId !== w.id) {
          state.selectedId = w.id;
          renderAll();
        }
        startMove(e, w);
      });

      dom.ccWidgetsLayer.appendChild(el);
    }

    updateToolbarSelectionState();
  }

  // ---------------- Move & Resize with NetBeans Snap Guides ----------------
  function clearGuides() {
    dom.ccGuidesLayer.innerHTML = '';
    dom.ccCoordHud.classList.add('hidden');
  }

  function showHud(w) {
    const cellW = state.cellW;
    const cellH = getCellH();
    dom.ccCoordHud.textContent = `${w.name}  (${w.x}, ${w.y}) [${w.width}×${w.height}]`;
    dom.ccCoordHud.classList.remove('hidden');
    const px = clamp((w.x - 1) * cellW, 4, Math.max(4, state.form.width * cellW - 150));
    const py = Math.max(4, (w.y - 1) * cellH - 22);
    dom.ccCoordHud.style.left = `${px}px`;
    dom.ccCoordHud.style.top = `${py}px`;
  }

  function computeAndDrawSnapGuides(movingWidget) {
    dom.ccGuidesLayer.innerHTML = '';
    if (!state.snapGuides) return;

    const cellW = state.cellW;
    const cellH = getCellH();
    const vLines = new Set();
    const hLines = new Set();

    const mLeft = movingWidget.x;
    const mRight = movingWidget.x + movingWidget.width;
    const mCx = movingWidget.x + movingWidget.width / 2;
    const mTop = movingWidget.y;
    const mBottom = movingWidget.y + movingWidget.height;
    const mCy = movingWidget.y + movingWidget.height / 2;

    // Canvas center alignment
    const stageCx = 1 + state.form.width / 2;
    const stageCy = 1 + state.form.height / 2;
    if (Math.abs(mCx - stageCx) < 0.6) vLines.add(stageCx);
    if (Math.abs(mCy - stageCy) < 0.6) hLines.add(stageCy);

    for (const other of state.widgets) {
      if (other.id === movingWidget.id) continue;
      const oLeft = other.x;
      const oRight = other.x + other.width;
      const oTop = other.y;
      const oBottom = other.y + other.height;

      if (mLeft === oLeft || mLeft === oRight) vLines.add(mLeft);
      if (mRight === oLeft || mRight === oRight) vLines.add(mRight);
      if (mTop === oTop || mTop === oBottom) hLines.add(mTop);
      if (mBottom === oTop || mBottom === oBottom) hLines.add(mBottom);
    }

    for (const vx of vLines) {
      const line = document.createElement('div');
      line.className = 'snap-guide-v';
      line.style.left = `${(vx - 1) * cellW}px`;
      dom.ccGuidesLayer.appendChild(line);
    }
    for (const hy of hLines) {
      const line = document.createElement('div');
      line.className = 'snap-guide-h';
      line.style.top = `${(hy - 1) * cellH}px`;
      dom.ccGuidesLayer.appendChild(line);
    }
  }

  function startMove(e, widget) {
    if (e.button !== 0) return;
    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const origX = widget.x;
    const origY = widget.y;
    const cellW = state.cellW;
    const cellH = getCellH();
    let moved = false;

    const onMouseMove = ev => {
      const dx = Math.round((ev.clientX - startMouseX) / cellW);
      const dy = Math.round((ev.clientY - startMouseY) / cellH);
      const nx = clamp(origX + dx, 1, Math.max(1, state.form.width - widget.width + 1));
      const ny = clamp(origY + dy, 1, Math.max(1, state.form.height - widget.height + 1));

      if (nx !== widget.x || ny !== widget.y) {
        widget.x = nx;
        widget.y = ny;
        moved = true;
        const el = dom.ccWidgetsLayer.querySelector(`.cc-widget[data-id="${widget.id}"]`);
        if (el) {
          el.style.left = `${(widget.x - 1) * cellW}px`;
          el.style.top = `${(widget.y - 1) * cellH}px`;
        }
        computeAndDrawSnapGuides(widget);
        showHud(widget);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      clearGuides();
      if (moved) {
        pushHistory();
        renderInspector();
        renderSourceViewIfActive();
        setStatus(`Moved ${widget.name} to (${widget.x}, ${widget.y}).`);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  function startResize(e, widget, dir) {
    e.stopPropagation();
    e.preventDefault();
    const def = WIDGET_DEFS[widget.type];
    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const origX = widget.x;
    const origY = widget.y;
    const origW = widget.width;
    const origH = widget.height;
    const cellW = state.cellW;
    const cellH = getCellH();
    let changed = false;

    const onMouseMove = ev => {
      const dx = Math.round((ev.clientX - startMouseX) / cellW);
      const dy = Math.round((ev.clientY - startMouseY) / cellH);

      let nx = origX;
      let ny = origY;
      let nw = origW;
      let nh = origH;

      if (dir.includes('e')) {
        nw = clamp(origW + dx, def.minW, state.form.width - origX + 1);
      }
      if (dir.includes('s') && !def.fixedH) {
        nh = clamp(origH + dy, def.minH, state.form.height - origY + 1);
      }
      if (dir.includes('w')) {
        const maxShift = origW - def.minW;
        const shift = clamp(dx, -(origX - 1), maxShift);
        nx = origX + shift;
        nw = origW - shift;
      }
      if (dir.includes('n') && !def.fixedH) {
        const maxShift = origH - def.minH;
        const shift = clamp(dy, -(origY - 1), maxShift);
        ny = origY + shift;
        nh = origH - shift;
      }

      if (nx !== widget.x || ny !== widget.y || nw !== widget.width || nh !== widget.height) {
        widget.x = nx;
        widget.y = ny;
        widget.width = nw;
        widget.height = nh;
        changed = true;
        renderDesignCanvas();
        computeAndDrawSnapGuides(widget);
        showHud(widget);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      clearGuides();
      if (changed) {
        pushHistory();
        renderInspector();
        renderSourceViewIfActive();
        setStatus(`Resized ${widget.name} to ${widget.width}×${widget.height}.`);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  // ---------------- Render Navigator Tree ----------------
  function renderNavigator() {
    dom.componentCount.textContent = `${state.widgets.length} item${state.widgets.length === 1 ? '' : 's'}`;
    dom.navigatorTree.innerHTML = '';

    // Root Form item
    const formRow = document.createElement('div');
    formRow.className = 'nav-item' + (state.selectedId === null ? ' selected' : '');
    const timerTag = state.form.updateEnabled
      ? `<span class="timer-pill" title="Periodic onUpdate every ${state.form.updateInterval}s">⏱ ${state.form.updateInterval}s</span>`
      : `<span class="nav-type">[Form]</span>`;
    formRow.innerHTML = `
      <span class="nav-icon">▣</span>
      <span class="nav-name">${state.form.name}</span>
      ${timerTag}
    `;
    formRow.addEventListener('click', () => {
      state.selectedId = null;
      renderAll();
    });
    dom.navigatorTree.appendChild(formRow);

    // Child components
    const sorted = [...state.widgets].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const w of sorted) {
      const def = WIDGET_DEFS[w.type];
      const row = document.createElement('div');
      row.className = 'nav-item child' + (w.id === state.selectedId ? ' selected' : '');
      row.innerHTML = `
        <span class="nav-icon">${def ? def.icon : '▪'}</span>
        <span class="nav-name">${w.name}</span>
        <span class="nav-type">[${def ? def.label : w.type}]</span>
        <button class="nav-del" title="Delete ${w.name}">✕</button>
      `;
      row.addEventListener('click', e => {
        if (e.target.classList.contains('nav-del')) return;
        state.selectedId = w.id;
        renderAll();
      });
      row.querySelector('.nav-del').addEventListener('click', e => {
        e.stopPropagation();
        deleteWidgetById(w.id);
      });
      dom.navigatorTree.appendChild(row);
    }

    const sel = getSelectedWidget();
    dom.statusSelection.textContent = sel
      ? `Selected: ${sel.name} (${sel.x},${sel.y} ${sel.width}×${sel.height})`
      : `Selected: ${state.form.name} [Form]`;
  }

  // ---------------- Render Properties & Events Inspector ----------------
  function createColorSwatchField(label, currentColorId, onChange) {
    const row = document.createElement('div');
    row.className = 'prop-row stacked';

    const cur = CC_COLOR_MAP[currentColorId] || CC_COLOR_MAP.black;
    const header = document.createElement('div');
    header.className = 'color-current';
    header.innerHTML = `
      <span style="color: var(--text-muted); font-size: 11px; margin-right:auto;">${label}</span>
      <span class="color-chip" style="background:${cur.hex}"></span>
      <span class="color-lua-name">${cur.lua}</span>
    `;
    row.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'cc-swatch-grid';
    for (const c of CC_COLORS) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'cc-swatch' + (c.id === currentColorId ? ' active' : '');
      sw.style.backgroundColor = c.hex;
      sw.title = `${c.label} (${c.lua})`;
      sw.addEventListener('click', () => onChange(c.id));
      grid.appendChild(sw);
    }
    row.appendChild(grid);
    return row;
  }

  function createTextRow(label, value, onChange, { mono = false, type = 'text', min, max, step } = {}) {
    const row = document.createElement('div');
    row.className = 'prop-row';

    const lbl = document.createElement('div');
    lbl.className = 'prop-label';
    lbl.textContent = label;

    const val = document.createElement('div');
    val.className = 'prop-val';

    const input = document.createElement('input');
    input.type = type;
    input.className = 'prop-input' + (mono ? ' mono' : '');
    input.value = value ?? '';
    if (min !== undefined) input.min = min;
    if (max !== undefined) input.max = max;
    if (step !== undefined) input.step = step;

    input.addEventListener('input', () => onChange(input.value, false));
    input.addEventListener('change', () => onChange(input.value, true));

    val.appendChild(input);
    row.appendChild(lbl);
    row.appendChild(val);
    return row;
  }

  function createSelectRow(label, value, options, onChange) {
    const row = document.createElement('div');
    row.className = 'prop-row';

    const lbl = document.createElement('div');
    lbl.className = 'prop-label';
    lbl.textContent = label;

    const val = document.createElement('div');
    val.className = 'prop-val';

    const sel = document.createElement('select');
    sel.className = 'prop-select';
    for (const opt of options) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (String(opt.value) === String(value)) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => onChange(sel.value));

    val.appendChild(sel);
    row.appendChild(lbl);
    row.appendChild(val);
    return row;
  }

  function createCheckboxRow(label, checked, onChange) {
    const row = document.createElement('div');
    row.className = 'prop-row';

    const lbl = document.createElement('div');
    lbl.className = 'prop-label';
    lbl.textContent = label;

    const val = document.createElement('div');
    val.className = 'prop-val';

    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = Boolean(checked);
    chk.addEventListener('change', () => onChange(chk.checked));

    val.appendChild(chk);
    row.appendChild(lbl);
    row.appendChild(val);
    return row;
  }

  function createTextareaRow(label, value, onChange, { mono = false, placeholder = '' } = {}) {
    const row = document.createElement('div');
    row.className = 'prop-row stacked';

    const lbl = document.createElement('div');
    lbl.style.color = 'var(--text-muted)';
    lbl.style.fontSize = '11px';
    lbl.textContent = label;

    const ta = document.createElement('textarea');
    ta.className = 'prop-textarea' + (mono ? ' mono' : '');
    ta.value = value ?? '';
    ta.placeholder = placeholder;
    ta.addEventListener('input', () => onChange(ta.value, false));
    ta.addEventListener('change', () => onChange(ta.value, true));

    row.appendChild(lbl);
    row.appendChild(ta);
    return row;
  }

  function createSectionTitle(text) {
    const div = document.createElement('div');
    div.className = 'prop-section-title';
    div.textContent = text;
    return div;
  }

  function renderInspector() {
    const w = getSelectedWidget();
    dom.inspectorTargetLabel.textContent = w ? `${w.name} (${WIDGET_DEFS[w.type].label})` : `${state.form.name} (Form)`;
    dom.inspectorBody.innerHTML = '';

    if (state.inspectorTab === 'events') {
      renderEventsInspector(w);
      return;
    }

    // ---- Form Properties ----
    if (!w) {
      dom.inspectorBody.appendChild(createSectionTitle('Form / Screen Settings'));
      dom.inspectorBody.appendChild(createTextRow('Form Name', state.form.name, (val, commit) => {
        state.form.name = sanitizeLuaIdentifier(val, 'MainForm');
        dom.editorFileName.textContent = `${state.form.name}.lua`;
        renderNavigator();
        renderSourceViewIfActive();
        if (commit) pushHistory();
      }, { mono: true }));

      dom.inspectorBody.appendChild(createTextRow('Title', state.form.title, (val, commit) => {
        state.form.title = val;
        renderSourceViewIfActive();
        if (commit) pushHistory();
      }));

      dom.inspectorBody.appendChild(createSelectRow('Target Device', state.form.target, [
        { value: 'term', label: 'Computer Terminal (term)' },
        { value: 'monitor', label: 'External Monitor (peripheral)' }
      ], val => {
        state.form.target = val;
        pushHistory();
        renderAll();
      }));

      if (state.form.target === 'monitor') {
        dom.inspectorBody.appendChild(createSelectRow('Monitor Side', state.form.monitorSide, [
          { value: 'auto', label: 'Auto (peripheral.find)' },
          { value: 'top', label: 'top' },
          { value: 'bottom', label: 'bottom' },
          { value: 'left', label: 'left' },
          { value: 'right', label: 'right' },
          { value: 'front', label: 'front' },
          { value: 'back', label: 'back' }
        ], val => {
          state.form.monitorSide = val;
          pushHistory();
          renderSourceViewIfActive();
        }));

        dom.inspectorBody.appendChild(createSelectRow('Text Scale', state.form.textScale, [
          { value: 0.5, label: '0.5 (Tiny / High-Res)' },
          { value: 1, label: '1.0 (Default)' },
          { value: 1.5, label: '1.5' },
          { value: 2, label: '2.0' },
          { value: 3, label: '3.0' },
          { value: 4, label: '4.0' },
          { value: 5, label: '5.0' }
        ], val => {
          state.form.textScale = Number(val);
          pushHistory();
          renderSourceViewIfActive();
        }));
      }

      dom.inspectorBody.appendChild(createTextRow('Width (cols)', state.form.width, (val, commit) => {
        const n = clamp(parseInt(val, 10) || 10, 7, 164);
        state.form.width = n;
        state.form.preset = 'custom';
        dom.presetSelect.value = 'custom';
        renderDesignCanvas();
        renderSourceViewIfActive();
        if (commit) pushHistory();
      }, { type: 'number', min: 7, max: 164, mono: true }));

      dom.inspectorBody.appendChild(createTextRow('Height (rows)', state.form.height, (val, commit) => {
        const n = clamp(parseInt(val, 10) || 5, 5, 81);
        state.form.height = n;
        state.form.preset = 'custom';
        dom.presetSelect.value = 'custom';
        renderDesignCanvas();
        renderSourceViewIfActive();
        if (commit) pushHistory();
      }, { type: 'number', min: 5, max: 81, mono: true }));

      dom.inspectorBody.appendChild(createSectionTitle('Periodic Display Update (Timer)'));
      dom.inspectorBody.appendChild(createCheckboxRow('Auto-Update', state.form.updateEnabled, v => {
        state.form.updateEnabled = v;
        pushHistory();
        renderAll();
      }));

      dom.inspectorBody.appendChild(createTextRow('Interval (sec)', state.form.updateInterval, (val, commit) => {
        const n = Math.max(0.05, Number(val) || 5);
        state.form.updateInterval = n;
        renderNavigator();
        renderSourceViewIfActive();
        if (commit) pushHistory();
      }, { type: 'number', min: 0.05, max: 3600, step: 0.5, mono: true }));

      const editTimerRow = document.createElement('div');
      editTimerRow.className = 'prop-row stacked';
      const editTimerBtn = document.createElement('button');
      editTimerBtn.type = 'button';
      editTimerBtn.className = 'tb-btn';
      editTimerBtn.textContent = '⏱ Edit onUpdate() / onInit() Lua →';
      editTimerBtn.addEventListener('click', () => {
        state.inspectorTab = 'events';
        dom.inspectorTabs.forEach(t => t.classList.toggle('active', t.dataset.inspector === 'events'));
        renderInspector();
      });
      editTimerRow.appendChild(editTimerBtn);
      dom.inspectorBody.appendChild(editTimerRow);

      dom.inspectorBody.appendChild(createSectionTitle('Screen Appearance'));
      dom.inspectorBody.appendChild(createColorSwatchField('Background Color', state.form.bgColor, c => {
        state.form.bgColor = c;
        pushHistory();
        renderAll();
      }));
      return;
    }

    // ---- Widget Properties ----
    const def = WIDGET_DEFS[w.type];
    const updateProp = (key, value, commit = true, rerenderInspector = false) => {
      w[key] = value;
      renderDesignCanvas();
      renderNavigator();
      renderSourceViewIfActive();
      if (commit) pushHistory();
      if (rerenderInspector) renderInspector();
    };

    dom.inspectorBody.appendChild(createSectionTitle('Identity & Geometry (1-based CC coords)'));
    dom.inspectorBody.appendChild(createTextRow('Variable Name', w.name, (val, commit) => {
      const clean = sanitizeLuaIdentifier(val, w.name);
      w.name = clean;
      dom.inspectorTargetLabel.textContent = `${w.name} (${def.label})`;
      renderNavigator();
      renderSourceViewIfActive();
      if (commit) pushHistory();
    }, { mono: true }));

    // Compact X / Y / W / H grid
    const geom = document.createElement('div');
    geom.className = 'geom-grid';
    const makeGeom = (lbl, key, min, max, disabled = false) => {
      const box = document.createElement('div');
      box.className = 'geom-field';
      const s = document.createElement('span');
      s.textContent = lbl;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'prop-input mono';
      inp.value = w[key];
      inp.min = min;
      inp.max = max;
      inp.disabled = disabled;
      inp.addEventListener('change', () => {
        const v = clamp(parseInt(inp.value, 10) || min, min, max);
        w[key] = v;
        w.x = clamp(w.x, 1, Math.max(1, state.form.width - w.width + 1));
        w.y = clamp(w.y, 1, Math.max(1, state.form.height - w.height + 1));
        pushHistory();
        renderAll();
      });
      box.appendChild(s);
      box.appendChild(inp);
      return box;
    };
    geom.appendChild(makeGeom('X', 'x', 1, state.form.width));
    geom.appendChild(makeGeom('Y', 'y', 1, state.form.height));
    geom.appendChild(makeGeom('W', 'width', def.minW, state.form.width));
    geom.appendChild(makeGeom('H', 'height', def.minH, state.form.height, Boolean(def.fixedH)));
    dom.inspectorBody.appendChild(geom);

    // Content & Behavior section
    dom.inspectorBody.appendChild(createSectionTitle('Content & Behavior'));

    if ('text' in w && w.type !== 'textarea') {
      const labelTxt = w.type === 'toggle' ? 'Off Text' : 'Text';
      dom.inspectorBody.appendChild(createTextRow(labelTxt, w.text, (v, c) => updateProp('text', v, c)));
    }
    if (w.type === 'textarea') {
      dom.inspectorBody.appendChild(createTextareaRow('Lines (one per row)', w.text, (v, c) => updateProp('text', v, c), { mono: true }));
    }
    if ('onText' in w) {
      dom.inspectorBody.appendChild(createTextRow('On Text', w.onText, (v, c) => updateProp('onText', v, c)));
    }
    if ('title' in w) {
      dom.inspectorBody.appendChild(createTextRow('Title', w.title, (v, c) => updateProp('title', v, c)));
    }
    if ('placeholder' in w) {
      dom.inspectorBody.appendChild(createTextRow('Placeholder', w.placeholder, (v, c) => updateProp('placeholder', v, c)));
    }
    if ('char' in w) {
      dom.inspectorBody.appendChild(createTextRow('Line Char', w.char, (v, c) => updateProp('char', (v || '-').slice(0, 1), c), { mono: true }));
    }
    if ('align' in w) {
      dom.inspectorBody.appendChild(createSelectRow('Alignment', w.align, [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' }
      ], v => updateProp('align', v, true)));
    }
    if ('border' in w) {
      dom.inspectorBody.appendChild(createSelectRow('Border', w.border, [
        { value: 'single', label: 'ASCII Box (+--+)' },
        { value: 'none', label: 'None (Solid Fill)' }
      ], v => updateProp('border', v, true)));
    }
    if ('showTitle' in w) {
      dom.inspectorBody.appendChild(createCheckboxRow('Show Title', w.showTitle, v => updateProp('showTitle', v, true)));
    }
    if ('showClose' in w) {
      dom.inspectorBody.appendChild(createCheckboxRow('Close Button [X]', w.showClose, v => updateProp('showClose', v, true)));
    }
    if ('checked' in w) {
      dom.inspectorBody.appendChild(createCheckboxRow('Checked / Active', w.checked, v => updateProp('checked', v, true)));
    }
    if ('min' in w) {
      dom.inspectorBody.appendChild(createTextRow('Min', w.min, (v, c) => updateProp('min', Number(v) || 0, c), { type: 'number', mono: true }));
      dom.inspectorBody.appendChild(createTextRow('Max', w.max, (v, c) => updateProp('max', Number(v) || 100, c), { type: 'number', mono: true }));
      dom.inspectorBody.appendChild(createTextRow('Value', w.value, (v, c) => updateProp('value', Number(v) || 0, c), { type: 'number', mono: true }));
    }
    if ('showPercent' in w) {
      dom.inspectorBody.appendChild(createCheckboxRow('Show Percent', w.showPercent, v => updateProp('showPercent', v, true)));
    }
    if ('items' in w) {
      dom.inspectorBody.appendChild(createTextareaRow('Items (one per line)', w.items, (v, c) => updateProp('items', v, c), { mono: true }));
      dom.inspectorBody.appendChild(createTextRow('Selected Row', w.selectedIndex, (v, c) => updateProp('selectedIndex', Math.max(1, parseInt(v, 10) || 1), c), { type: 'number', min: 1, mono: true }));
    }

    // Colors section
    dom.inspectorBody.appendChild(createSectionTitle('ComputerCraft Colors'));
    dom.inspectorBody.appendChild(createColorSwatchField('Background', w.bgColor, c => updateProp('bgColor', c, true, true)));
    dom.inspectorBody.appendChild(createColorSwatchField('Text / Foreground', w.fgColor, c => updateProp('fgColor', c, true, true)));

    if ('borderColor' in w) {
      dom.inspectorBody.appendChild(createColorSwatchField('Border Color', w.borderColor, c => updateProp('borderColor', c, true, true)));
    }
    if ('accentColor' in w) {
      const lbl = w.type === 'window' ? 'Title Bar Color' : (w.type === 'listbox' ? 'Selection Color' : 'Accent / Fill Color');
      dom.inspectorBody.appendChild(createColorSwatchField(lbl, w.accentColor, c => updateProp('accentColor', c, true, true)));
    }
    if ('titleFgColor' in w) {
      dom.inspectorBody.appendChild(createColorSwatchField('Title Text Color', w.titleFgColor, c => updateProp('titleFgColor', c, true, true)));
    }
    if ('activeBgColor' in w) {
      const lbl = w.type === 'toggle' ? 'ON Background' : 'Pressed Background';
      dom.inspectorBody.appendChild(createColorSwatchField(lbl, w.activeBgColor, c => updateProp('activeBgColor', c, true, true)));
    }
    if ('activeFgColor' in w) {
      dom.inspectorBody.appendChild(createColorSwatchField('ON Text Color', w.activeFgColor, c => updateProp('activeFgColor', c, true, true)));
    }
    if ('selectedFgColor' in w) {
      dom.inspectorBody.appendChild(createColorSwatchField('Selected Text', w.selectedFgColor, c => updateProp('selectedFgColor', c, true, true)));
    }
    if ('placeholderColor' in w) {
      dom.inspectorBody.appendChild(createColorSwatchField('Placeholder Color', w.placeholderColor, c => updateProp('placeholderColor', c, true, true)));
    }
  }

  function renderEventsInspector(w) {
    if (!w) {
      if (!state.form.events) state.form.events = { onInit: '', onUpdate: '' };
      const formName = sanitizeLuaIdentifier(state.form.name || 'MainForm', 'MainForm');

      // 1. Periodic Timer Update Event Card
      const updateCard = document.createElement('div');
      updateCard.className = 'event-card';
      updateCard.innerHTML = `
        <div class="event-header">
          <div class="event-sig">function ${formName}_onUpdate(form, tick)</div>
          <span class="event-hint" title="Type or press Ctrl+Space for ComputerCraft Lua autocomplete">Ctrl+Space</span>
        </div>
        <div class="event-subdesc">Runs automatically on an <code>os.startTimer</code> interval and redraws the display after updating components.</div>
        <div class="event-timer-bar">
          <label class="event-timer-toggle">
            <input type="checkbox" id="chkFormAutoUpdate" ${state.form.updateEnabled ? 'checked' : ''} />
            <span>Enable Timer</span>
          </label>
          <label class="event-timer-interval">
            <span>Every</span>
            <input type="number" id="numFormUpdateInterval" class="prop-input mono" min="0.05" max="3600" step="0.5" value="${state.form.updateInterval}" />
            <span>sec</span>
          </label>
        </div>
      `;

      const chkEnable = updateCard.querySelector('#chkFormAutoUpdate');
      const numInterval = updateCard.querySelector('#numFormUpdateInterval');
      chkEnable.addEventListener('change', () => {
        state.form.updateEnabled = chkEnable.checked;
        pushHistory();
        renderNavigator();
        renderSourceViewIfActive();
        if (state.mode === 'preview') initPreviewState();
      });
      numInterval.addEventListener('input', () => {
        const n = Math.max(0.05, Number(numInterval.value) || 5);
        state.form.updateInterval = n;
        renderNavigator();
        renderSourceViewIfActive();
      });
      numInterval.addEventListener('change', () => {
        state.form.updateInterval = Math.max(0.05, Number(numInterval.value) || 5);
        numInterval.value = state.form.updateInterval;
        pushHistory();
        renderNavigator();
        renderSourceViewIfActive();
        if (state.mode === 'preview') initPreviewState();
      });

      const taUpdate = document.createElement('textarea');
      taUpdate.className = 'prop-textarea mono event-code-editor';
      taUpdate.spellcheck = false;
      taUpdate.autocomplete = 'off';
      taUpdate.placeholder = `-- Runs every ${state.form.updateInterval}s (screen redraws after)\n-- Try: form.byName. or peripheral.find(...)`;
      taUpdate.value = state.form.events.onUpdate || '';
      taUpdate.addEventListener('input', () => {
        state.form.events.onUpdate = taUpdate.value;
        renderSourceViewIfActive();
      });
      taUpdate.addEventListener('change', () => pushHistory());

      if (typeof LuaAutocomplete !== 'undefined') {
        LuaAutocomplete.attach(taUpdate, () => ({
          form: state.form,
          widgets: state.widgets,
          widget: null,
          eventName: 'onUpdate'
        }));
      }
      updateCard.appendChild(taUpdate);
      dom.inspectorBody.appendChild(updateCard);

      // 2. Startup onInit Event Card
      const initCard = document.createElement('div');
      initCard.className = 'event-card';
      initCard.innerHTML = `
        <div class="event-header">
          <div class="event-sig">function ${formName}_onInit(form)</div>
          <span class="event-hint" title="Type or press Ctrl+Space for ComputerCraft Lua autocomplete">Ctrl+Space</span>
        </div>
        <div class="event-subdesc">Optional startup hook run once after <code>initComponents()</code> (e.g., wrap peripherals).</div>
      `;

      const taInit = document.createElement('textarea');
      taInit.className = 'prop-textarea mono event-code-editor';
      taInit.spellcheck = false;
      taInit.autocomplete = 'off';
      taInit.placeholder = `-- Runs once when the program starts\n-- e.g. reactor = peripheral.find("BigReactors-Reactor")`;
      taInit.value = state.form.events.onInit || '';
      taInit.addEventListener('input', () => {
        state.form.events.onInit = taInit.value;
        renderSourceViewIfActive();
      });
      taInit.addEventListener('change', () => pushHistory());

      if (typeof LuaAutocomplete !== 'undefined') {
        LuaAutocomplete.attach(taInit, () => ({
          form: state.form,
          widgets: state.widgets,
          widget: null,
          eventName: 'onInit'
        }));
      }
      initCard.appendChild(taInit);
      dom.inspectorBody.appendChild(initCard);
      return;
    }
    const def = WIDGET_DEFS[w.type];
    if (!def || !def.events.length) {
      dom.inspectorBody.innerHTML = `<div class="event-empty"><strong>${w.name}</strong> (${def.label}) is a display/layout component and does not emit pointer events.</div>`;
      return;
    }
    const varName = sanitizeLuaIdentifier(w.name);
    for (const ev of def.events) {
      const card = document.createElement('div');
      card.className = 'event-card';
      const sig = ev === 'onChange'
        ? (w.type === 'listbox' ? `(self, value, index)` : `(self, value)`)
        : `(self)`;
      card.innerHTML = `
        <div class="event-header">
          <div class="event-sig">function ${varName}_${ev}${sig}</div>
          <span class="event-hint" title="Type or press Ctrl+Space for ComputerCraft Lua autocomplete">Ctrl+Space</span>
        </div>
      `;

      const ta = document.createElement('textarea');
      ta.className = 'prop-textarea mono event-code-editor';
      ta.spellcheck = false;
      ta.autocomplete = 'off';
      ta.placeholder = `-- Type Lua or press Ctrl+Space\n-- Try: self., colors., redstone., or ${sanitizeLuaIdentifier(state.form.name, 'MainForm')}.byName.`;
      ta.value = (w.events && w.events[ev]) || '';
      ta.addEventListener('input', () => {
        if (!w.events) w.events = {};
        w.events[ev] = ta.value;
        renderSourceViewIfActive();
      });
      ta.addEventListener('change', () => pushHistory());

      if (typeof LuaAutocomplete !== 'undefined') {
        LuaAutocomplete.attach(ta, () => ({
          form: state.form,
          widgets: state.widgets,
          widget: w,
          eventName: ev
        }));
      }

      card.appendChild(ta);
      dom.inspectorBody.appendChild(card);
    }
  }

  // ---------------- Source (Lua) View ----------------
  function renderSourceView() {
    const code = generateLuaScript(state.form, state.widgets);
    const lineCount = code.split('\n').length;
    dom.sourceStats.textContent = `${lineCount} lines · ${state.widgets.length} components · CC: Tweaked Lua`;

    const gutterLines = [];
    for (let i = 1; i <= lineCount; i++) gutterLines.push(i);
    dom.sourceGutter.textContent = gutterLines.join('\n');
    dom.sourceCode.innerHTML = highlightLua(code);
  }

  function renderSourceViewIfActive() {
    if (state.mode === 'source') renderSourceView();
  }

  // ---------------- Interactive Preview Simulator ----------------
  function appendPreviewLog(msg) {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const entry = document.createElement('div');
    entry.className = 'console-entry';
    entry.innerHTML = `<span class="console-time">[${ts}]</span>${msg}`;
    dom.previewLog.appendChild(entry);
    dom.previewLog.scrollTop = dom.previewLog.scrollHeight;
  }

  function stopPreviewTimer() {
    if (state.previewTimerId !== null) {
      clearInterval(state.previewTimerId);
      state.previewTimerId = null;
    }
  }

  function firePreviewTick() {
    if (!state.previewState) return;
    state.previewState.tickCount = (state.previewState.tickCount || 0) + 1;
    const tick = state.previewState.tickCount;
    const formName = sanitizeLuaIdentifier(state.form.name || 'MainForm', 'MainForm');
    const body = (state.form.events && state.form.events.onUpdate) ? state.form.events.onUpdate.trim() : '';
    const firstCodeLine = body
      .split('\n')
      .map(l => l.trim())
      .find(l => l && !l.startsWith('--'));
    const summary = firstCodeLine ? ` → ${firstCodeLine}` : ' (screen redrawn)';
    appendPreviewLog(`[Timer] ${formName}_onUpdate(form, tick=${tick})${summary}`);
    renderPreviewCanvas();
  }

  function initPreviewState() {
    stopPreviewTimer();
    state.previewState = {
      widgets: deepClone(state.widgets).sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)),
      focusedId: null,
      tickCount: 0
    };
    dom.previewLog.innerHTML = '';
    const deviceTitle = state.form.target === 'monitor'
      ? `Advanced Monitor (${state.form.monitorSide}, scale ${state.form.textScale}) — ${state.form.width}×${state.form.height}`
      : `Advanced Computer — CraftOS 1.8 (${state.form.width}×${state.form.height})`;
    dom.previewBezelTitle.textContent = deviceTitle;

    const timerOn = Boolean(state.form.updateEnabled);
    const intervalSec = Math.max(0.05, Number(state.form.updateInterval) || 5);
    dom.previewTimerBadge.classList.toggle('hidden', !timerOn);
    dom.btnTriggerTick.classList.toggle('hidden', !timerOn);
    dom.previewTimerBadge.textContent = `⏱ Auto-Update: ${intervalSec}s`;

    appendPreviewLog(`Started preview of ${state.form.name} (${state.widgets.length} components).`);
    if (state.form.events && state.form.events.onInit && state.form.events.onInit.trim()) {
      appendPreviewLog(`[Init] ${sanitizeLuaIdentifier(state.form.name)}_onInit(form) executed.`);
    }
    if (timerOn) {
      appendPreviewLog(`[Timer] Scheduled onUpdate every ${intervalSec}s (os.startTimer).`);
      state.previewTimerId = setInterval(firePreviewTick, Math.max(100, intervalSec * 1000));
    }
    renderPreviewCanvas();
  }

  function renderPreviewCanvas() {
    if (!state.previewState) return;
    const cellW = state.cellW;
    const cellH = getCellH();
    dom.ccPreviewStage.style.width = `${state.form.width * cellW}px`;
    dom.ccPreviewStage.style.height = `${state.form.height * cellH}px`;
    dom.ccPreviewStage.style.backgroundColor = getColorHex(state.form.bgColor);
    dom.ccPreviewStage.innerHTML = '';

    for (const w of state.previewState.widgets) {
      if (w.visible === false) continue;
      const el = document.createElement('div');
      el.className = 'cc-widget';
      el.style.cursor = 'pointer';
      el.style.left = `${(w.x - 1) * cellW}px`;
      el.style.top = `${(w.y - 1) * cellH}px`;
      el.style.width = `${w.width * cellW}px`;
      el.style.height = `${w.height * cellH}px`;
      el.style.zIndex = String(w.zIndex || 1);
      el.appendChild(createWidgetSurfaceDOM(w, state.previewState));
      dom.ccPreviewStage.appendChild(el);
    }
  }

  function handlePreviewClick(e) {
    if (!state.previewState) return;
    const rect = dom.ccPreviewStage.getBoundingClientRect();
    const px = Math.floor((e.clientX - rect.left) / state.cellW) + 1;
    const py = Math.floor((e.clientY - rect.top) / getCellH()) + 1;
    state.previewState.focusedId = null;

    const list = state.previewState.widgets;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (c.visible === false) continue;
      if (px >= c.x && px <= c.x + c.width - 1 && py >= c.y && py <= c.y + c.height - 1) {
        if (c.type === 'button') {
          c._pressed = true;
          renderPreviewCanvas();
          setTimeout(() => { c._pressed = false; renderPreviewCanvas(); }, 110);
          const snippet = c.events && c.events.onClick ? ` → ${c.events.onClick.trim()}` : '';
          appendPreviewLog(`${c.name}:onClick() fired${snippet}`);
          return;
        }
        if (c.type === 'toggle' || c.type === 'checkbox') {
          c.checked = !c.checked;
          const snippet = c.events && c.events.onChange ? ` → ${c.events.onChange.trim()}` : '';
          appendPreviewLog(`${c.name}:onChange(${c.checked})${snippet}`);
          renderPreviewCanvas();
          return;
        }
        if (c.type === 'textfield') {
          state.previewState.focusedId = c.id;
          dom.ccPreviewStage.focus();
          appendPreviewLog(`Focused ${c.name} — type to input text, Enter to submit.`);
          renderPreviewCanvas();
          return;
        }
        if (c.type === 'slider') {
          const ratio = (px - c.x) / Math.max(1, c.width - 1);
          const min = Number(c.min) || 0;
          const max = Number(c.max) || 100;
          c.value = Math.round(min + ratio * (max - min));
          const snippet = c.events && c.events.onChange ? ` → ${c.events.onChange.trim()}` : '';
          appendPreviewLog(`${c.name}:onChange(${c.value})${snippet}`);
          renderPreviewCanvas();
          return;
        }
        if (c.type === 'listbox') {
          const items = String(c.items || '').split('\n');
          const idx = (py - c.y) + 1;
          if (idx >= 1 && idx <= items.length) {
            c.selectedIndex = idx;
            appendPreviewLog(`${c.name}:onChange("${items[idx - 1]}", ${idx})`);
            renderPreviewCanvas();
          }
          return;
        }
        if (c.type === 'window' && c.showClose && py === c.y && px >= c.x + c.width - 3) {
          appendPreviewLog(`${c.name}:onClose() fired`);
          return;
        }
      }
    }
    renderPreviewCanvas();
  }

  function handlePreviewKeyDown(e) {
    if (state.mode !== 'preview' || !state.previewState || !state.previewState.focusedId) return;
    const f = state.previewState.widgets.find(w => w.id === state.previewState.focusedId);
    if (!f) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      f.text = String(f.text || '').slice(0, -1);
      renderPreviewCanvas();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      appendPreviewLog(`${f.name}:onSubmit("${f.text}")`);
      state.previewState.focusedId = null;
      renderPreviewCanvas();
    } else if (e.key === 'Escape') {
      state.previewState.focusedId = null;
      renderPreviewCanvas();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      f.text = String(f.text || '') + e.key;
      renderPreviewCanvas();
    }
  }

  // ---------------- Actions (Delete, Duplicate, Z-Order, Export) ----------------
  function deleteWidgetById(id) {
    const idx = state.widgets.findIndex(w => w.id === id);
    if (idx === -1) return;
    const removed = state.widgets.splice(idx, 1)[0];
    if (state.selectedId === id) state.selectedId = null;
    pushHistory();
    renderAll();
    setStatus(`Deleted ${removed.name}.`);
  }

  function duplicateSelected() {
    const w = getSelectedWidget();
    if (!w) return;
    const copy = createWidget(w.type, w.x + 1, w.y + 1, {
      ...deepClone(w),
      name: generateUniqueName(w.type),
      zIndex: nextZIndex()
    });
    state.widgets.push(copy);
    state.selectedId = copy.id;
    pushHistory();
    renderAll();
    setStatus(`Duplicated ${w.name} → ${copy.name}.`);
  }

  function bringToFront() {
    const w = getSelectedWidget();
    if (!w) return;
    w.zIndex = nextZIndex();
    pushHistory();
    renderAll();
    setStatus(`Brought ${w.name} to front.`);
  }

  function sendToBack() {
    const w = getSelectedWidget();
    if (!w) return;
    const minZ = state.widgets.reduce((m, c) => Math.min(m, c.zIndex || 1), 1);
    w.zIndex = minZ - 1;
    // Normalize zIndex to stay >= 1
    const sorted = [...state.widgets].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    sorted.forEach((c, idx) => { c.zIndex = idx + 1; });
    pushHistory();
    renderAll();
    setStatus(`Sent ${w.name} to back.`);
  }

  function updateToolbarSelectionState() {
    const hasSel = Boolean(getSelectedWidget());
    dom.btnDuplicate.disabled = !hasSel;
    dom.btnBringFront.disabled = !hasSel;
    dom.btnSendBack.disabled = !hasSel;
    dom.btnDelete.disabled = !hasSel;
  }

  async function copyLuaToClipboard() {
    const code = generateLuaScript(state.form, state.widgets);
    try {
      await navigator.clipboard.writeText(code);
      showToast('Copied ComputerCraft Lua script to clipboard!');
    } catch (_) {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Copied ComputerCraft Lua script to clipboard!');
    }
  }

  function downloadFile(filename, content, mime = 'text/plain') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function downloadLuaScript() {
    const code = generateLuaScript(state.form, state.widgets);
    const filename = `${sanitizeLuaIdentifier(state.form.name, 'MainForm')}.lua`;
    downloadFile(filename, code, 'text/x-lua');
    showToast(`Downloaded ${filename}`);
  }

  function exportProjectJson() {
    const data = JSON.stringify({
      version: 1,
      form: state.form,
      widgets: state.widgets
    }, null, 2);
    const filename = `${sanitizeLuaIdentifier(state.form.name, 'MainForm')}.ccform.json`;
    downloadFile(filename, data, 'application/json');
    showToast(`Saved ${filename}`);
  }

  function importProjectJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.form || !Array.isArray(parsed.widgets)) {
          throw new Error('Invalid CC-LuaFrameForm file');
        }
        state.form = {
        ...state.form,
        ...parsed.form,
        updateEnabled: parsed.form.updateEnabled ?? false,
        updateInterval: parsed.form.updateInterval ?? 5,
        events: {
          onInit: '',
          onUpdate: '',
          ...(parsed.form.events || {})
        }
      };
        state.widgets = parsed.widgets;
        state.nextId = state.widgets.length + 10;
        state.selectedId = null;
        pushHistory();
        renderAll();
        showToast(`Imported ${file.name}`);
      } catch (err) {
        showToast(`Import failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
  }

  // ---------------- Mode & Inspector Switching ----------------
  function switchMode(mode) {
    if (mode !== 'preview') stopPreviewTimer();
    state.mode = mode;
    dom.modeTabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    dom.paneDesign.classList.toggle('active', mode === 'design');
    dom.paneSource.classList.toggle('active', mode === 'source');
    dom.panePreview.classList.toggle('active', mode === 'preview');

    if (mode === 'source') renderSourceView();
    if (mode === 'preview') initPreviewState();
  }

  function renderAll() {
    dom.presetSelect.value = state.form.preset || 'custom';
    renderDesignCanvas();
    renderNavigator();
    renderInspector();
    if (state.mode === 'source') renderSourceView();
    if (state.mode === 'preview') initPreviewState();
    updateUndoRedoButtons();
  }

  // ---------------- Event Wiring ----------------
  function bindEvents() {
    // Populate screen presets
    for (const p of CC_SCREEN_PRESETS) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      dom.presetSelect.appendChild(opt);
    }

    dom.presetSelect.addEventListener('change', () => {
      const preset = CC_SCREEN_PRESETS.find(p => p.id === dom.presetSelect.value);
      if (!preset) return;
      state.form.preset = preset.id;
      if (preset.id !== 'custom') {
        state.form.width = preset.width;
        state.form.height = preset.height;
        state.form.target = preset.target;
        state.form.textScale = preset.textScale;
        // Keep existing widgets inside bounds
        for (const w of state.widgets) {
          w.width = Math.min(w.width, state.form.width);
          w.height = Math.min(w.height, state.form.height);
          w.x = clamp(w.x, 1, Math.max(1, state.form.width - w.width + 1));
          w.y = clamp(w.y, 1, Math.max(1, state.form.height - w.height + 1));
        }
        pushHistory();
        renderAll();
        setStatus(`Switched display preset to ${preset.label}.`);
      } else {
        state.selectedId = null;
        renderAll();
        setStatus('Select custom Width & Height in the Form Properties panel.');
      }
    });

    // Menu & Toolbar buttons
    dom.btnNewBlank.addEventListener('click', createBlankForm);
    dom.btnLoadDemo.addEventListener('click', loadDemoForm);
    dom.btnExportJson.addEventListener('click', exportProjectJson);
    dom.btnImportJson.addEventListener('click', () => dom.fileImportInput.click());
    dom.fileImportInput.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) {
        importProjectJson(e.target.files[0]);
        e.target.value = '';
      }
    });

    dom.btnCopyLua.addEventListener('click', copyLuaToClipboard);
    dom.btnCopyLuaSource.addEventListener('click', copyLuaToClipboard);
    dom.btnDownloadLua.addEventListener('click', downloadLuaScript);
    dom.btnDownloadLuaSource.addEventListener('click', downloadLuaScript);

    dom.btnUndo.addEventListener('click', undo);
    dom.btnRedo.addEventListener('click', redo);
    dom.btnDuplicate.addEventListener('click', duplicateSelected);
    dom.btnBringFront.addEventListener('click', bringToFront);
    dom.btnSendBack.addEventListener('click', sendToBack);
    dom.btnDelete.addEventListener('click', () => {
      if (state.selectedId) deleteWidgetById(state.selectedId);
    });
    dom.btnSelectForm.addEventListener('click', () => {
      state.selectedId = null;
      renderAll();
    });

    dom.chkShowGrid.addEventListener('change', () => {
      state.showGrid = dom.chkShowGrid.checked;
      dom.ccGridOverlay.classList.toggle('hidden', !state.showGrid);
    });
    dom.chkSnapGuides.addEventListener('change', () => {
      state.snapGuides = dom.chkSnapGuides.checked;
    });

    dom.zoomRange.addEventListener('input', () => {
      state.cellW = Number(dom.zoomRange.value);
      applyStageSize();
      renderDesignCanvas();
      if (state.mode === 'preview') renderPreviewCanvas();
    });

    // Mode tabs (Design | Source | Preview)
    dom.modeTabs.forEach(tab => {
      tab.addEventListener('click', () => switchMode(tab.dataset.mode));
    });

    // Inspector tabs (Properties | Events)
    dom.inspectorTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        state.inspectorTab = tab.dataset.inspector;
        dom.inspectorTabs.forEach(t => t.classList.toggle('active', t.dataset.inspector === state.inspectorTab));
        renderInspector();
      });
    });

    // Stage click to deselect -> select Form
    dom.ccStage.addEventListener('mousedown', e => {
      if (e.target === dom.ccStage || e.target === dom.ccWidgetsLayer) {
        if (state.selectedId !== null) {
          state.selectedId = null;
          renderAll();
        }
      }
    });

    // Stage cursor coordinate tracker
    dom.ccStage.addEventListener('mousemove', e => {
      const rect = dom.ccStage.getBoundingClientRect();
      const cx = clamp(Math.floor((e.clientX - rect.left) / state.cellW) + 1, 1, state.form.width);
      const cy = clamp(Math.floor((e.clientY - rect.top) / getCellH()) + 1, 1, state.form.height);
      dom.statusCursor.textContent = `Cursor: (${cx}, ${cy})`;
    });
    dom.ccStage.addEventListener('mouseleave', () => {
      dom.statusCursor.textContent = 'Cursor: —';
    });

    // Stage Drag-and-Drop from Palette
    dom.ccStage.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      dom.ccStage.classList.add('drag-over');
    });
    dom.ccStage.addEventListener('dragleave', () => {
      dom.ccStage.classList.remove('drag-over');
    });
    dom.ccStage.addEventListener('drop', e => {
      e.preventDefault();
      dom.ccStage.classList.remove('drag-over');
      const type = e.dataTransfer.getData('text/cc-widget-type');
      if (!type || !WIDGET_DEFS[type]) return;
      const rect = dom.ccStage.getBoundingClientRect();
      const dropX = Math.floor((e.clientX - rect.left) / state.cellW) + 1;
      const dropY = Math.floor((e.clientY - rect.top) / getCellH()) + 1;
      const w = createWidget(type, dropX, dropY);
      if (!w) return;
      state.widgets.push(w);
      state.selectedId = w.id;
      pushHistory();
      renderAll();
      setStatus(`Dropped ${w.name} (${WIDGET_DEFS[type].label}) at (${w.x}, ${w.y}).`);
    });

    // Preview interactions
    dom.ccPreviewStage.addEventListener('mousedown', handlePreviewClick);
    dom.ccPreviewStage.addEventListener('keydown', handlePreviewKeyDown);
    dom.btnTriggerTick.addEventListener('click', firePreviewTick);
    dom.btnResetPreview.addEventListener('click', initPreviewState);
    dom.btnClearLog.addEventListener('click', () => { dom.previewLog.innerHTML = ''; });

    // Keyboard shortcuts for Design mode
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) || '';
      const isEditingInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isEditingInput) {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isEditingInput) {
        e.preventDefault();
        redo();
        return;
      }
      if (state.mode !== 'design' || isEditingInput) return;

      const w = getSelectedWidget();
      if (!w) return;
      const def = WIDGET_DEFS[w.type];

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteWidgetById(w.id);
        return;
      }

      let changed = false;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (e.shiftKey) { w.width = Math.max(def.minW, w.width - 1); }
        else { w.x = Math.max(1, w.x - 1); }
        changed = true;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (e.shiftKey) { w.width = Math.min(state.form.width - w.x + 1, w.width + 1); }
        else { w.x = Math.min(state.form.width - w.width + 1, w.x + 1); }
        changed = true;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (e.shiftKey && !def.fixedH) { w.height = Math.max(def.minH, w.height - 1); }
        else { w.y = Math.max(1, w.y - 1); }
        changed = true;
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (e.shiftKey && !def.fixedH) { w.height = Math.min(state.form.height - w.y + 1, w.height + 1); }
        else { w.y = Math.min(state.form.height - w.height + 1, w.y + 1); }
        changed = true;
      }

      if (changed) {
        pushHistory();
        renderAll();
      }
    });
  }

  // ---------------- Boot ----------------
  function init() {
    renderPalette();
    bindEvents();
    if (loadFromLocalStorage()) {
      pushHistory(false);
      renderAll();
      setStatus('Restored your saved CC-LuaFrameForm session.');
    } else {
      loadDemoForm();
    }
  }

  init();
})();
