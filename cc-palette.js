/**
 * ComputerCraft (CC: Tweaked) colors, screen presets, and widget definitions.
 */

const CC_COLORS = [
  { id: 'white',     lua: 'colors.white',     blit: '0', hex: '#F0F0F0', label: 'White' },
  { id: 'orange',    lua: 'colors.orange',    blit: '1', hex: '#F2B233', label: 'Orange' },
  { id: 'magenta',   lua: 'colors.magenta',   blit: '2', hex: '#E57FD8', label: 'Magenta' },
  { id: 'lightBlue', lua: 'colors.lightBlue', blit: '3', hex: '#99B2F2', label: 'Light Blue' },
  { id: 'yellow',    lua: 'colors.yellow',    blit: '4', hex: '#DEDE6C', label: 'Yellow' },
  { id: 'lime',      lua: 'colors.lime',      blit: '5', hex: '#7FCC19', label: 'Lime' },
  { id: 'pink',      lua: 'colors.pink',      blit: '6', hex: '#F2B2CC', label: 'Pink' },
  { id: 'gray',      lua: 'colors.gray',      blit: '7', hex: '#4C4C4C', label: 'Gray' },
  { id: 'lightGray', lua: 'colors.lightGray', blit: '8', hex: '#999999', label: 'Light Gray' },
  { id: 'cyan',      lua: 'colors.cyan',      blit: '9', hex: '#4C99B2', label: 'Cyan' },
  { id: 'purple',    lua: 'colors.purple',    blit: 'a', hex: '#B266E5', label: 'Purple' },
  { id: 'blue',      lua: 'colors.blue',      blit: 'b', hex: '#3366CC', label: 'Blue' },
  { id: 'brown',     lua: 'colors.brown',     blit: 'c', hex: '#7F664C', label: 'Brown' },
  { id: 'green',     lua: 'colors.green',     blit: 'd', hex: '#57A64E', label: 'Green' },
  { id: 'red',       lua: 'colors.red',       blit: 'e', hex: '#CC4C4C', label: 'Red' },
  { id: 'black',     lua: 'colors.black',     blit: 'f', hex: '#111111', label: 'Black' }
];

const CC_COLOR_MAP = Object.fromEntries(CC_COLORS.map(c => [c.id, c]));

const CC_SCREEN_PRESETS = [
  { id: 'computer',    label: 'Computer (51×19)',          width: 51, height: 19, target: 'term',    textScale: 1 },
  { id: 'pocket',      label: 'Pocket Computer (26×20)',   width: 26, height: 20, target: 'term',    textScale: 1 },
  { id: 'turtle',      label: 'Turtle (39×13)',            width: 39, height: 13, target: 'term',    textScale: 1 },
  { id: 'mon_1x1',     label: 'Monitor 1×1 (7×5)',         width: 7,  height: 5,  target: 'monitor', textScale: 1 },
  { id: 'mon_2x2',     label: 'Monitor 2×2 (18×12)',       width: 18, height: 12, target: 'monitor', textScale: 1 },
  { id: 'mon_3x2',     label: 'Monitor 3×2 (29×12)',       width: 29, height: 12, target: 'monitor', textScale: 1 },
  { id: 'mon_4x3',     label: 'Monitor 4×3 (39×19)',       width: 39, height: 19, target: 'monitor', textScale: 1 },
  { id: 'mon_5x3',     label: 'Monitor 5×3 (50×19)',       width: 50, height: 19, target: 'monitor', textScale: 1 },
  { id: 'mon_5x3_05',  label: 'Monitor 5×3 @0.5 (100×38)', width: 100, height: 38, target: 'monitor', textScale: 0.5 },
  { id: 'mon_6x4',     label: 'Monitor 6×4 (61×26)',       width: 61, height: 26, target: 'monitor', textScale: 1 },
  { id: 'custom',      label: 'Custom Size...',            width: 51, height: 19, target: 'term',    textScale: 1 }
];

const WIDGET_CATEGORIES = [
  { id: 'containers', label: 'CC Containers' },
  { id: 'controls',   label: 'CC Controls' },
  { id: 'display',    label: 'CC Display' }
];

const WIDGET_DEFS = {
  panel: {
    type: 'panel',
    label: 'Panel',
    swingAlias: 'JPanel',
    category: 'containers',
    prefix: 'pnl',
    icon: '▢',
    minW: 3, minH: 2,
    defaults: {
      width: 20, height: 8,
      title: 'Panel',
      bgColor: 'gray',
      fgColor: 'white',
      borderColor: 'lightGray',
      border: 'single', // 'none' | 'single'
      showTitle: true
    },
    events: []
  },
  window: {
    type: 'window',
    label: 'Frame',
    swingAlias: 'JInternalFrame',
    category: 'containers',
    prefix: 'frm',
    icon: '▣',
    minW: 8, minH: 4,
    defaults: {
      width: 28, height: 11,
      title: 'Window',
      bgColor: 'gray',
      fgColor: 'white',
      accentColor: 'blue',
      titleFgColor: 'white',
      showClose: true
    },
    events: ['onClose']
  },
  hline: {
    type: 'hline',
    label: 'H-Separator',
    swingAlias: 'JSeparator (H)',
    category: 'containers',
    prefix: 'sepH',
    icon: '━',
    minW: 2, minH: 1,
    fixedH: 1,
    defaults: {
      width: 18, height: 1,
      char: '-',
      bgColor: 'black',
      fgColor: 'lightGray'
    },
    events: []
  },
  button: {
    type: 'button',
    label: 'Button',
    swingAlias: 'JButton',
    category: 'controls',
    prefix: 'btn',
    icon: '⬚',
    minW: 3, minH: 1,
    defaults: {
      width: 12, height: 3,
      text: 'Button',
      align: 'center',
      bgColor: 'blue',
      fgColor: 'white',
      activeBgColor: 'lightBlue'
    },
    events: ['onClick']
  },
  toggle: {
    type: 'toggle',
    label: 'Toggle Button',
    swingAlias: 'JToggleButton',
    category: 'controls',
    prefix: 'tgl',
    icon: '⏻',
    minW: 4, minH: 1,
    defaults: {
      width: 12, height: 3,
      text: 'OFF',
      onText: 'ON',
      checked: false,
      bgColor: 'red',
      fgColor: 'white',
      activeBgColor: 'lime',
      activeFgColor: 'black'
    },
    events: ['onChange']
  },
  checkbox: {
    type: 'checkbox',
    label: 'CheckBox',
    swingAlias: 'JCheckBox',
    category: 'controls',
    prefix: 'chk',
    icon: '☑',
    minW: 5, minH: 1,
    fixedH: 1,
    defaults: {
      width: 14, height: 1,
      text: 'Enable',
      checked: true,
      bgColor: 'black',
      fgColor: 'white',
      accentColor: 'lime'
    },
    events: ['onChange']
  },
  textfield: {
    type: 'textfield',
    label: 'TextField',
    swingAlias: 'JTextField',
    category: 'controls',
    prefix: 'txt',
    icon: '⌨',
    minW: 5, minH: 1,
    fixedH: 1,
    defaults: {
      width: 16, height: 1,
      text: '',
      placeholder: 'Enter text...',
      bgColor: 'white',
      fgColor: 'black',
      placeholderColor: 'lightGray'
    },
    events: ['onChange', 'onSubmit']
  },
  slider: {
    type: 'slider',
    label: 'Slider',
    swingAlias: 'JSlider',
    category: 'controls',
    prefix: 'sld',
    icon: '🎚',
    minW: 6, minH: 1,
    fixedH: 1,
    defaults: {
      width: 16, height: 1,
      min: 0, max: 100, value: 50,
      bgColor: 'gray',
      accentColor: 'cyan',
      fgColor: 'white'
    },
    events: ['onChange']
  },
  listbox: {
    type: 'listbox',
    label: 'ListBox',
    swingAlias: 'JList',
    category: 'controls',
    prefix: 'lst',
    icon: '☰',
    minW: 6, minH: 3,
    defaults: {
      width: 16, height: 6,
      items: 'Reactor 1\nReactor 2\nTurbine A\nBattery Bank',
      selectedIndex: 1,
      bgColor: 'gray',
      fgColor: 'white',
      accentColor: 'lightBlue',
      selectedFgColor: 'black'
    },
    events: ['onChange']
  },
  label: {
    type: 'label',
    label: 'Label',
    swingAlias: 'JLabel',
    category: 'display',
    prefix: 'lbl',
    icon: 'A',
    minW: 2, minH: 1,
    fixedH: 1,
    defaults: {
      width: 14, height: 1,
      text: 'Label Text',
      align: 'left',
      bgColor: 'black',
      fgColor: 'white'
    },
    events: []
  },
  progressbar: {
    type: 'progressbar',
    label: 'ProgressBar',
    swingAlias: 'JProgressBar',
    category: 'display',
    prefix: 'prg',
    icon: '▰',
    minW: 5, minH: 1,
    defaults: {
      width: 18, height: 1,
      min: 0, max: 100, value: 65,
      showPercent: true,
      bgColor: 'gray',
      accentColor: 'green',
      fgColor: 'white'
    },
    events: []
  },
  textarea: {
    type: 'textarea',
    label: 'TextArea',
    swingAlias: 'JTextArea',
    category: 'display',
    prefix: 'txa',
    icon: '▤',
    minW: 6, minH: 2,
    defaults: {
      width: 20, height: 5,
      text: 'System status: OK\nPower: 14,200 RF/t\nCoolant: 98%',
      bgColor: 'black',
      fgColor: 'lime'
    },
    events: []
  }
};

function getColorHex(colorId) {
  return (CC_COLOR_MAP[colorId] || CC_COLOR_MAP.black).hex;
}

function getColorLua(colorId) {
  return (CC_COLOR_MAP[colorId] || CC_COLOR_MAP.black).lua;
}

function sanitizeLuaIdentifier(name, fallback = 'widget') {
  let clean = String(name || '').replace(/[^a-zA-Z0-9_]/g, '_');
  if (!clean || /^[0-9]/.test(clean)) {
    clean = '_' + clean;
  }
  const keywords = new Set([
    'and','break','do','else','elseif','end','false','for','function','goto',
    'if','in','local','nil','not','or','repeat','return','then','true','until','while'
  ]);
  if (keywords.has(clean)) clean += '_';
  return clean || fallback;
}
