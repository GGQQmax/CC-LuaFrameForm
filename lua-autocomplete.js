/**
 * Lua + ComputerCraft (CC: Tweaked) Context-Aware Autocomplete Engine
 * Powers IDE-style code completion inside CC-LuaFrameForm's Events editor.
 */

const LUA_CC_API_MEMBERS = {
  redstone: [
    { label: 'setOutput', insert: 'setOutput("back", true)', kind: 'fn', detail: '(side, on) — Set redstone signal' },
    { label: 'getOutput', insert: 'getOutput("back")', kind: 'fn', detail: '(side) -> boolean' },
    { label: 'getInput', insert: 'getInput("back")', kind: 'fn', detail: '(side) -> boolean' },
    { label: 'setAnalogOutput', insert: 'setAnalogOutput("back", 15)', kind: 'fn', detail: '(side, 0..15) — Analog strength' },
    { label: 'getAnalogOutput', insert: 'getAnalogOutput("back")', kind: 'fn', detail: '(side) -> number' },
    { label: 'getAnalogInput', insert: 'getAnalogInput("back")', kind: 'fn', detail: '(side) -> number' },
    { label: 'getSides', insert: 'getSides()', kind: 'fn', detail: '() -> table of sides' },
    { label: 'setBundledOutput', insert: 'setBundledOutput("back", colors.red)', kind: 'fn', detail: '(side, mask)' },
    { label: 'getBundledInput', insert: 'getBundledInput("back")', kind: 'fn', detail: '(side) -> mask' },
    { label: 'testBundledInput', insert: 'testBundledInput("back", colors.red)', kind: 'fn', detail: '(side, color) -> boolean' }
  ],
  peripheral: [
    { label: 'find', insert: 'find("monitor")', kind: 'fn', detail: '(type, [filter]) -> peripheral' },
    { label: 'wrap', insert: 'wrap("right")', kind: 'fn', detail: '(side) -> peripheral' },
    { label: 'isPresent', insert: 'isPresent("right")', kind: 'fn', detail: '(side) -> boolean' },
    { label: 'getType', insert: 'getType("right")', kind: 'fn', detail: '(side) -> string' },
    { label: 'getNames', insert: 'getNames()', kind: 'fn', detail: '() -> table' },
    { label: 'call', insert: 'call("right", "method")', kind: 'fn', detail: '(side, method, ...)' }
  ],
  term: [
    { label: 'clear', insert: 'clear()', kind: 'fn', detail: '() — Clear screen' },
    { label: 'clearLine', insert: 'clearLine()', kind: 'fn', detail: '() — Clear current row' },
    { label: 'setCursorPos', insert: 'setCursorPos(1, 1)', kind: 'fn', detail: '(x, y)' },
    { label: 'getCursorPos', insert: 'getCursorPos()', kind: 'fn', detail: '() -> x, y' },
    { label: 'getSize', insert: 'getSize()', kind: 'fn', detail: '() -> w, h' },
    { label: 'setTextColor', insert: 'setTextColor(colors.white)', kind: 'fn', detail: '(color)' },
    { label: 'setBackgroundColor', insert: 'setBackgroundColor(colors.black)', kind: 'fn', detail: '(color)' },
    { label: 'write', insert: 'write("")', kind: 'fn', detail: '(text)' },
    { label: 'blit', insert: 'blit("text", "0000", "ffff")', kind: 'fn', detail: '(text, fg, bg)' },
    { label: 'scroll', insert: 'scroll(1)', kind: 'fn', detail: '(lines)' },
    { label: 'isColor', insert: 'isColor()', kind: 'fn', detail: '() -> boolean' }
  ],
  os: [
    { label: 'pullEvent', insert: 'pullEvent()', kind: 'fn', detail: '([filter]) -> event, ...' },
    { label: 'startTimer', insert: 'startTimer(1)', kind: 'fn', detail: '(seconds) -> timerId' },
    { label: 'cancelTimer', insert: 'cancelTimer(id)', kind: 'fn', detail: '(timerId)' },
    { label: 'queueEvent', insert: 'queueEvent("custom")', kind: 'fn', detail: '(name, ...)' },
    { label: 'clock', insert: 'clock()', kind: 'fn', detail: '() -> uptime seconds' },
    { label: 'time', insert: 'time()', kind: 'fn', detail: '([locale]) -> world time' },
    { label: 'epoch', insert: 'epoch("utc")', kind: 'fn', detail: '([locale]) -> ms' },
    { label: 'getComputerID', insert: 'getComputerID()', kind: 'fn', detail: '() -> number' },
    { label: 'getComputerLabel', insert: 'getComputerLabel()', kind: 'fn', detail: '() -> string' },
    { label: 'setComputerLabel', insert: 'setComputerLabel("")', kind: 'fn', detail: '(label)' },
    { label: 'reboot', insert: 'reboot()', kind: 'fn', detail: '() — Reboot computer' },
    { label: 'shutdown', insert: 'shutdown()', kind: 'fn', detail: '() — Shutdown computer' }
  ],
  rednet: [
    { label: 'open', insert: 'open("top")', kind: 'fn', detail: '(modemSide)' },
    { label: 'close', insert: 'close("top")', kind: 'fn', detail: '([modemSide])' },
    { label: 'send', insert: 'send(id, message, "proto")', kind: 'fn', detail: '(receiverID, msg, [protocol])' },
    { label: 'broadcast', insert: 'broadcast(message, "proto")', kind: 'fn', detail: '(msg, [protocol])' },
    { label: 'receive', insert: 'receive("proto", 5)', kind: 'fn', detail: '([protocol], [timeout])' },
    { label: 'host', insert: 'host("proto", "name")', kind: 'fn', detail: '(protocol, hostname)' },
    { label: 'lookup', insert: 'lookup("proto")', kind: 'fn', detail: '(protocol, [hostname])' }
  ],
  fs: [
    { label: 'exists', insert: 'exists("file.txt")', kind: 'fn', detail: '(path) -> boolean' },
    { label: 'open', insert: 'open("file.txt", "r")', kind: 'fn', detail: '(path, mode) -> handle' },
    { label: 'list', insert: 'list("/")', kind: 'fn', detail: '(dir) -> table' },
    { label: 'makeDir', insert: 'makeDir("dir")', kind: 'fn', detail: '(path)' },
    { label: 'delete', insert: 'delete("file.txt")', kind: 'fn', detail: '(path)' },
    { label: 'isDir', insert: 'isDir("dir")', kind: 'fn', detail: '(path) -> boolean' }
  ],
  textutils: [
    { label: 'serialize', insert: 'serialize(tbl)', kind: 'fn', detail: '(table) -> string' },
    { label: 'unserialize', insert: 'unserialize(str)', kind: 'fn', detail: '(string) -> table' },
    { label: 'serializeJSON', insert: 'serializeJSON(tbl)', kind: 'fn', detail: '(table) -> json' },
    { label: 'unserializeJSON', insert: 'unserializeJSON(str)', kind: 'fn', detail: '(json) -> table' },
    { label: 'formatTime', insert: 'formatTime(os.time(), true)', kind: 'fn', detail: '(time, twentyFourHour)' }
  ],
  shell: [
    { label: 'run', insert: 'run("program")', kind: 'fn', detail: '(cmd, ...) -> boolean' },
    { label: 'execute', insert: 'execute("program")', kind: 'fn', detail: '(prog, ...) -> boolean' },
    { label: 'dir', insert: 'dir()', kind: 'fn', detail: '() -> current dir' },
    { label: 'exit', insert: 'exit()', kind: 'fn', detail: '() — Exit shell' }
  ],
  keys: [
    { label: 'enter', insert: 'enter', kind: 'prop', detail: 'Enter key' },
    { label: 'backspace', insert: 'backspace', kind: 'prop', detail: 'Backspace key' },
    { label: 'escape', insert: 'escape', kind: 'prop', detail: 'Escape key' },
    { label: 'space', insert: 'space', kind: 'prop', detail: 'Spacebar' },
    { label: 'tab', insert: 'tab', kind: 'prop', detail: 'Tab key' },
    { label: 'up', insert: 'up', kind: 'prop', detail: 'Up arrow' },
    { label: 'down', insert: 'down', kind: 'prop', detail: 'Down arrow' },
    { label: 'left', insert: 'left', kind: 'prop', detail: 'Left arrow' },
    { label: 'right', insert: 'right', kind: 'prop', detail: 'Right arrow' },
    { label: 'q', insert: 'q', kind: 'prop', detail: 'Q key' }
  ],
  math: [
    { label: 'floor', insert: 'floor(x)', kind: 'fn', detail: '(x) -> int' },
    { label: 'ceil', insert: 'ceil(x)', kind: 'fn', detail: '(x) -> int' },
    { label: 'min', insert: 'min(a, b)', kind: 'fn', detail: '(a, b, ...)' },
    { label: 'max', insert: 'max(a, b)', kind: 'fn', detail: '(a, b, ...)' },
    { label: 'abs', insert: 'abs(x)', kind: 'fn', detail: '(x)' },
    { label: 'random', insert: 'random(1, 100)', kind: 'fn', detail: '([m], [n])' },
    { label: 'sqrt', insert: 'sqrt(x)', kind: 'fn', detail: '(x)' }
  ],
  string: [
    { label: 'format', insert: 'format("%s", val)', kind: 'fn', detail: '(fmt, ...)' },
    { label: 'sub', insert: 'sub(str, 1, 5)', kind: 'fn', detail: '(s, i, [j])' },
    { label: 'rep', insert: 'rep("-", 10)', kind: 'fn', detail: '(s, n)' },
    { label: 'find', insert: 'find(str, pat)', kind: 'fn', detail: '(s, pattern)' },
    { label: 'gsub', insert: 'gsub(str, pat, rep)', kind: 'fn', detail: '(s, pattern, repl)' },
    { label: 'lower', insert: 'lower(str)', kind: 'fn', detail: '(s)' },
    { label: 'upper', insert: 'upper(str)', kind: 'fn', detail: '(s)' }
  ],
  table: [
    { label: 'insert', insert: 'insert(tbl, val)', kind: 'fn', detail: '(list, [pos], value)' },
    { label: 'remove', insert: 'remove(tbl, idx)', kind: 'fn', detail: '(list, [pos])' },
    { label: 'concat', insert: 'concat(tbl, ", ")', kind: 'fn', detail: '(list, [sep])' },
    { label: 'sort', insert: 'sort(tbl)', kind: 'fn', detail: '(list, [comp])' }
  ]
};

// Aliases
LUA_CC_API_MEMBERS.rs = LUA_CC_API_MEMBERS.redstone;
LUA_CC_API_MEMBERS.screen = LUA_CC_API_MEMBERS.term;

const LUA_GLOBAL_COMPLETIONS = [
  // CC Globals / APIs
  { label: 'colors', insert: 'colors.', kind: 'api', detail: 'ComputerCraft 16-color palette', retrigger: true },
  { label: 'redstone', insert: 'redstone.', kind: 'api', detail: 'Redstone I/O API', retrigger: true },
  { label: 'rs', insert: 'rs.', kind: 'api', detail: 'Alias for redstone API', retrigger: true },
  { label: 'peripheral', insert: 'peripheral.', kind: 'api', detail: 'Wrap/find attached peripherals', retrigger: true },
  { label: 'screen', insert: 'screen.', kind: 'api', detail: 'Active target display (term/monitor)', retrigger: true },
  { label: 'term', insert: 'term.', kind: 'api', detail: 'Terminal display API', retrigger: true },
  { label: 'os', insert: 'os.', kind: 'api', detail: 'CraftOS events, timers & system', retrigger: true },
  { label: 'rednet', insert: 'rednet.', kind: 'api', detail: 'Wireless/wired networking', retrigger: true },
  { label: 'fs', insert: 'fs.', kind: 'api', detail: 'Filesystem API', retrigger: true },
  { label: 'textutils', insert: 'textutils.', kind: 'api', detail: 'Serialization & formatting', retrigger: true },
  { label: 'shell', insert: 'shell.', kind: 'api', detail: 'Shell execution API', retrigger: true },
  { label: 'keys', insert: 'keys.', kind: 'api', detail: 'Key code constants', retrigger: true },
  { label: 'math', insert: 'math.', kind: 'api', detail: 'Lua math library', retrigger: true },
  { label: 'string', insert: 'string.', kind: 'api', detail: 'Lua string library', retrigger: true },
  { label: 'table', insert: 'table.', kind: 'api', detail: 'Lua table library', retrigger: true },
  // Built-in functions
  { label: 'draw', insert: 'draw()', kind: 'fn', detail: 'Redraw the entire form' },
  { label: 'sleep', insert: 'sleep(0.5)', kind: 'fn', detail: '(seconds) — Pause coroutine' },
  { label: 'print', insert: 'print()', kind: 'fn', detail: '(...) — Print to terminal' },
  { label: 'tostring', insert: 'tostring()', kind: 'fn', detail: '(val) -> string' },
  { label: 'tonumber', insert: 'tonumber()', kind: 'fn', detail: '(str) -> number' },
  { label: 'ipairs', insert: 'ipairs()', kind: 'fn', detail: '(table) — Array iterator' },
  { label: 'pairs', insert: 'pairs()', kind: 'fn', detail: '(table) — Key-value iterator' },
  // Keywords & snippets
  { label: 'local', insert: 'local ', kind: 'kw', detail: 'Local variable declaration' },
  { label: 'if ... then', insert: 'if condition then\n    \nend', kind: 'kw', detail: 'Conditional block' },
  { label: 'elseif', insert: 'elseif condition then', kind: 'kw', detail: 'Else-if branch' },
  { label: 'else', insert: 'else', kind: 'kw', detail: 'Else branch' },
  { label: 'for i = 1, n', insert: 'for i = 1, 10 do\n    \nend', kind: 'kw', detail: 'Numeric for loop' },
  { label: 'for _, v in ipairs', insert: 'for _, v in ipairs(tbl) do\n    \nend', kind: 'kw', detail: 'Array for loop' },
  { label: 'while', insert: 'while condition do\n    \nend', kind: 'kw', detail: 'While loop' },
  { label: 'function', insert: 'function ()\n    \nend', kind: 'kw', detail: 'Function definition' },
  { label: 'return', insert: 'return ', kind: 'kw', detail: 'Return from handler' },
  { label: 'true', insert: 'true', kind: 'kw', detail: 'Boolean true' },
  { label: 'false', insert: 'false', kind: 'kw', detail: 'Boolean false' },
  { label: 'nil', insert: 'nil', kind: 'kw', detail: 'Nil value' },
  { label: 'and', insert: 'and ', kind: 'kw', detail: 'Logical AND' },
  { label: 'or', insert: 'or ', kind: 'kw', detail: 'Logical OR' },
  { label: 'not', insert: 'not ', kind: 'kw', detail: 'Logical NOT' }
];

function getWidgetMemberCompletions(widget) {
  const base = [
    { label: 'name', insert: 'name', kind: 'prop', detail: 'string — Component variable name' },
    { label: 'visible', insert: 'visible', kind: 'prop', detail: 'boolean — Show/hide component' },
    { label: 'x', insert: 'x', kind: 'prop', detail: 'number — 1-based column' },
    { label: 'y', insert: 'y', kind: 'prop', detail: 'number — 1-based row' },
    { label: 'w', insert: 'w', kind: 'prop', detail: 'number — Width in columns' },
    { label: 'h', insert: 'h', kind: 'prop', detail: 'number — Height in rows' },
    { label: 'bgColor', insert: 'bgColor', kind: 'prop', detail: 'colors.* — Background color' },
    { label: 'fgColor', insert: 'fgColor', kind: 'prop', detail: 'colors.* — Text color' }
  ];

  if (!widget) return base;
  const extras = [];
  switch (widget.type) {
    case 'button':
      extras.push(
        { label: 'text', insert: 'text', kind: 'prop', detail: 'string — Button label' },
        { label: 'activeBgColor', insert: 'activeBgColor', kind: 'prop', detail: 'colors.* — Pressed background' },
        { label: 'align', insert: 'align', kind: 'prop', detail: '"left" | "center" | "right"' }
      );
      break;
    case 'toggle':
      extras.push(
        { label: 'checked', insert: 'checked', kind: 'prop', detail: 'boolean — Current ON/OFF state' },
        { label: 'text', insert: 'text', kind: 'prop', detail: 'string — OFF label' },
        { label: 'onText', insert: 'onText', kind: 'prop', detail: 'string — ON label' },
        { label: 'activeBgColor', insert: 'activeBgColor', kind: 'prop', detail: 'colors.* — ON background' },
        { label: 'activeFgColor', insert: 'activeFgColor', kind: 'prop', detail: 'colors.* — ON text color' }
      );
      break;
    case 'checkbox':
      extras.push(
        { label: 'checked', insert: 'checked', kind: 'prop', detail: 'boolean — Checked state' },
        { label: 'text', insert: 'text', kind: 'prop', detail: 'string — Checkbox label' },
        { label: 'accentColor', insert: 'accentColor', kind: 'prop', detail: 'colors.* — Checked mark color' }
      );
      break;
    case 'textfield':
      extras.push(
        { label: 'text', insert: 'text', kind: 'prop', detail: 'string — Current input text' },
        { label: 'placeholder', insert: 'placeholder', kind: 'prop', detail: 'string — Placeholder text' }
      );
      break;
    case 'slider':
    case 'progressbar':
      extras.push(
        { label: 'value', insert: 'value', kind: 'prop', detail: 'number — Current value' },
        { label: 'min', insert: 'min', kind: 'prop', detail: 'number — Minimum value' },
        { label: 'max', insert: 'max', kind: 'prop', detail: 'number — Maximum value' },
        { label: 'accentColor', insert: 'accentColor', kind: 'prop', detail: 'colors.* — Fill bar color' }
      );
      if (widget.type === 'progressbar') {
        extras.push({ label: 'showPercent', insert: 'showPercent', kind: 'prop', detail: 'boolean — Show % label' });
      }
      break;
    case 'listbox':
      extras.push(
        { label: 'items', insert: 'items', kind: 'prop', detail: 'table — List items array' },
        { label: 'selectedIndex', insert: 'selectedIndex', kind: 'prop', detail: 'number — 1-based selected row' },
        { label: 'accentColor', insert: 'accentColor', kind: 'prop', detail: 'colors.* — Selected row bg' }
      );
      break;
    case 'label':
      extras.push(
        { label: 'text', insert: 'text', kind: 'prop', detail: 'string — Label text' },
        { label: 'align', insert: 'align', kind: 'prop', detail: '"left" | "center" | "right"' }
      );
      break;
    case 'textarea':
      extras.push(
        { label: 'lines', insert: 'lines', kind: 'prop', detail: 'table — Array of text lines' }
      );
      break;
    case 'panel':
    case 'window':
      extras.push(
        { label: 'title', insert: 'title', kind: 'prop', detail: 'string — Title text' }
      );
      break;
  }
  return [...extras, ...base];
}

function getColorCompletions() {
  return CC_COLORS.map(c => ({
    label: c.id,
    insert: c.id,
    kind: 'col',
    swatch: c.hex,
    detail: `${c.label} (${c.lua})`
  }));
}

/**
 * Given text up to caret and current form/widget context, returns { replaceStart, items }.
 */
function getLuaCompletions(textBeforeCaret, context) {
  const formName = sanitizeLuaIdentifier(context.form.name || 'MainForm', 'MainForm');
  const widgets = context.widgets || [];
  const currentWidget = context.widget || null;
  const eventName = context.eventName || '';

  // Match chain like: ReactorControlForm.byName.prgEnergy.val  OR  redstone.setO  OR  self.ch
  const chainMatch = textBeforeCaret.match(/([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)(\.([A-Za-z0-9_]*))$/);
  if (chainMatch) {
    const baseChain = chainMatch[1];
    const partial = chainMatch[3] || '';
    const replaceStart = textBeforeCaret.length - partial.length;
    const parts = baseChain.split('.');
    let candidates = [];

    if (parts.length === 1) {
      const root = parts[0];
      if (root === 'colors' || root === 'colours') {
        candidates = getColorCompletions();
      } else if (root === 'self') {
        candidates = getWidgetMemberCompletions(currentWidget);
      } else if (root === formName || root === 'form') {
        candidates = [
          { label: 'byName', insert: 'byName.', kind: 'prop', detail: 'Lookup any component by name', retrigger: true },
          { label: 'running', insert: 'running', kind: 'prop', detail: 'boolean — Set false to exit app' },
          { label: 'updateInterval', insert: 'updateInterval', kind: 'prop', detail: `number — Update interval (${context.form.updateInterval ?? 5}s)` },
          { label: 'focused', insert: 'focused', kind: 'prop', detail: 'component | nil — Focused TextField' },
          { label: 'bgColor', insert: 'bgColor', kind: 'prop', detail: 'colors.* — Screen background' },
          { label: 'width', insert: 'width', kind: 'prop', detail: `number — ${context.form.width} cols` },
          { label: 'height', insert: 'height', kind: 'prop', detail: `number — ${context.form.height} rows` },
          { label: 'components', insert: 'components', kind: 'prop', detail: 'table — Ordered component list' }
        ];
      } else if (LUA_CC_API_MEMBERS[root]) {
        candidates = LUA_CC_API_MEMBERS[root];
      }
    } else if (parts.length === 2 && (parts[0] === formName || parts[0] === 'form') && parts[1] === 'byName') {
      candidates = widgets.map(w => {
        const wName = sanitizeLuaIdentifier(w.name);
        const def = WIDGET_DEFS[w.type];
        return {
          label: wName,
          insert: wName + '.',
          kind: 'cmp',
          detail: `${def ? def.label : w.type} (${w.x},${w.y})`,
          retrigger: true
        };
      });
    } else if (parts.length === 3 && (parts[0] === formName || parts[0] === 'form') && parts[1] === 'byName') {
      const targetWidget = widgets.find(w => sanitizeLuaIdentifier(w.name) === parts[2]);
      if (targetWidget) {
        candidates = getWidgetMemberCompletions(targetWidget);
      }
    }

    const q = partial.toLowerCase();
    const filtered = candidates.filter(c => c.label.toLowerCase().startsWith(q) || c.label.toLowerCase().includes(q));
    filtered.sort((a, b) => {
      const aStarts = a.label.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.label.toLowerCase().startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.label.localeCompare(b.label);
    });
    return { replaceStart, items: filtered };
  }

  // Otherwise match standalone word token
  const wordMatch = textBeforeCaret.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
  const partial = wordMatch ? wordMatch[1] : '';
  const replaceStart = textBeforeCaret.length - partial.length;

  const locals = [];
  if (currentWidget) {
    locals.push({ label: 'self', insert: 'self.', kind: 'var', detail: `${currentWidget.name} (this component)`, retrigger: true });
  } else {
    locals.push({ label: 'form', insert: 'form.', kind: 'var', detail: `${formName} (form state & byName)`, retrigger: true });
  }
  locals.push({ label: formName, insert: formName + '.', kind: 'var', detail: 'Current form state & components', retrigger: true });

  if (eventName === 'onUpdate') {
    locals.push({ label: 'tick', insert: 'tick', kind: 'var', detail: 'number — Update tick counter (1, 2, ...)' });
  }
  if (eventName === 'onChange') {
    locals.push({ label: 'value', insert: 'value', kind: 'var', detail: 'New component value' });
    if (currentWidget && currentWidget.type === 'listbox') {
      locals.push({ label: 'index', insert: 'index', kind: 'var', detail: '1-based selected row index' });
    }
  }

  // Quick access to any form widget via Form.byName.<name>
  const quickWidgets = widgets.map(w => {
    const wName = sanitizeLuaIdentifier(w.name);
    const def = WIDGET_DEFS[w.type];
    return {
      label: wName,
      insert: `${formName}.byName.${wName}.`,
      kind: 'cmp',
      detail: `${formName}.byName.${wName} [${def ? def.label : w.type}]`,
      retrigger: true
    };
  });

  const all = [...locals, ...quickWidgets, ...LUA_GLOBAL_COMPLETIONS];
  const q = partial.toLowerCase();
  const filtered = q
    ? all.filter(c => c.label.toLowerCase().includes(q))
    : all;

  filtered.sort((a, b) => {
    if (!q) return 0;
    const aExact = a.label.toLowerCase().startsWith(q) ? 0 : 1;
    const bExact = b.label.toLowerCase().startsWith(q) ? 0 : 1;
    return aExact - bExact || a.label.localeCompare(b.label);
  });

  return { replaceStart, items: filtered.slice(0, 18) };
}

/**
 * Computes approximate viewport { top, left } coordinates of the caret inside a textarea.
 */
function getTextareaCaretCoords(textarea, position) {
  const mirror = document.createElement('div');
  const style = window.getComputedStyle(textarea);
  const props = [
    'boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize'
  ];
  mirror.style.position = 'fixed';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.wordWrap = 'break-word';
  mirror.style.overflow = 'hidden';
  for (const p of props) mirror.style[p] = style[p];

  mirror.textContent = textarea.value.slice(0, position);
  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.appendChild(marker);
  document.body.appendChild(mirror);

  const taRect = textarea.getBoundingClientRect();
  const lineHeight = parseFloat(style.lineHeight) || 16;
  const top = taRect.top + marker.offsetTop - textarea.scrollTop + lineHeight + 2;
  const left = taRect.left + marker.offsetLeft - textarea.scrollLeft;

  document.body.removeChild(mirror);
  return { top, left };
}

/**
 * Singleton IDE Autocomplete Popup Controller attached to any Events textarea.
 */
const LuaAutocomplete = (() => {
  let popupEl = null;
  let listEl = null;
  let activeTextarea = null;
  let activeContext = null;
  let currentItems = [];
  let currentReplaceStart = 0;
  let selectedIdx = 0;
  let isOpen = false;

  function ensurePopup() {
    if (popupEl) return;
    popupEl = document.createElement('div');
    popupEl.className = 'lua-ac-popup hidden';
    popupEl.innerHTML = `
      <div class="lua-ac-list"></div>
      <div class="lua-ac-footer">
        <span>↑↓ Select</span>
        <span>Tab / Enter Insert</span>
        <span>Ctrl+Space</span>
      </div>
    `;
    listEl = popupEl.querySelector('.lua-ac-list');
    document.body.appendChild(popupEl);

    document.addEventListener('mousedown', e => {
      if (isOpen && !popupEl.contains(e.target) && e.target !== activeTextarea) {
        close();
      }
    });
  }

  function close() {
    if (!popupEl) return;
    popupEl.classList.add('hidden');
    isOpen = false;
    currentItems = [];
  }

  function renderList() {
    listEl.innerHTML = '';
    currentItems.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'lua-ac-item' + (idx === selectedIdx ? ' active' : '');

      const badge = item.swatch
        ? `<span class="lua-ac-swatch" style="background:${item.swatch}"></span>`
        : `<span class="lua-ac-kind kind-${item.kind}">${item.kind}</span>`;

      row.innerHTML = `
        ${badge}
        <span class="lua-ac-label">${item.label}</span>
        <span class="lua-ac-detail">${item.detail || ''}</span>
      `;

      row.addEventListener('mousedown', e => {
        e.preventDefault(); // Keep textarea focused
        acceptItem(idx);
      });
      row.addEventListener('mouseenter', () => {
        selectedIdx = idx;
        updateActiveRow();
      });

      listEl.appendChild(row);
    });
    scrollActiveIntoView();
  }

  function updateActiveRow() {
    const rows = listEl.children;
    for (let i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('active', i === selectedIdx);
    }
    scrollActiveIntoView();
  }

  function scrollActiveIntoView() {
    const active = listEl.children[selectedIdx];
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function positionPopup() {
    if (!activeTextarea || !popupEl) return;
    const caretPos = activeTextarea.selectionStart;
    const coords = getTextareaCaretCoords(activeTextarea, caretPos);
    const popupW = 290;
    const popupH = Math.min(230, popupEl.offsetHeight || 200);

    let left = coords.left;
    let top = coords.top;

    if (left + popupW > window.innerWidth - 10) {
      left = Math.max(8, window.innerWidth - popupW - 10);
    }
    if (top + popupH > window.innerHeight - 10) {
      const taRect = activeTextarea.getBoundingClientRect();
      top = Math.max(8, coords.top - popupH - 22);
      if (top < 8) top = Math.max(8, taRect.top - popupH - 4);
    }

    popupEl.style.left = `${left}px`;
    popupEl.style.top = `${top}px`;
  }

  function open(textarea, context, force = false) {
    ensurePopup();
    activeTextarea = textarea;
    activeContext = context;

    const pos = textarea.selectionStart;
    const before = textarea.value.slice(0, pos);
    const endsWithDot = /\.$/.test(before);
    const endsWithWord = /[A-Za-z_][A-Za-z0-9_]*$/.test(before);

    if (!force && !endsWithDot && !endsWithWord) {
      close();
      return;
    }

    const { replaceStart, items } = getLuaCompletions(before, context);
    if (!items.length) {
      close();
      return;
    }

    currentReplaceStart = replaceStart;
    currentItems = items;
    selectedIdx = 0;
    isOpen = true;

    renderList();
    popupEl.classList.remove('hidden');
    positionPopup();
  }

  function acceptItem(idx) {
    if (!activeTextarea || !currentItems[idx]) return;
    const item = currentItems[idx];
    const ta = activeTextarea;
    const pos = ta.selectionStart;
    const before = ta.value.slice(0, currentReplaceStart);
    const after = ta.value.slice(pos);

    const insertText = item.insert;
    ta.value = before + insertText + after;

    // Place caret smartly: inside () for empty parens, or before closing quote/arg, or at end
    let newCursor = before.length + insertText.length;
    if (insertText.endsWith('()')) {
      newCursor = before.length + insertText.length - 1;
    } else if (insertText.includes('\n    \nend')) {
      newCursor = before.length + insertText.indexOf('\n    \nend') + 5;
    }

    ta.focus();
    ta.setSelectionRange(newCursor, newCursor);
    ta.dispatchEvent(new Event('input', { bubbles: true }));

    if (item.retrigger) {
      open(ta, activeContext, true);
    } else {
      close();
    }
  }

  function attach(textarea, getContext) {
    ensurePopup();

    textarea.addEventListener('input', () => {
      open(textarea, getContext(), false);
    });

    textarea.addEventListener('keydown', e => {
      // Ctrl+Space manually triggers autocomplete
      if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
        e.preventDefault();
        open(textarea, getContext(), true);
        return;
      }

      if (isOpen && activeTextarea === textarea) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIdx = (selectedIdx + 1) % currentItems.length;
          updateActiveRow();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIdx = (selectedIdx - 1 + currentItems.length) % currentItems.length;
          updateActiveRow();
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          acceptItem(selectedIdx);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          close();
          return;
        }
      } else if (e.key === 'Tab' && !e.shiftKey) {
        // Insert 2-space indent in code editor when autocomplete isn't open
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = textarea.value.slice(0, start) + '  ' + textarea.value.slice(end);
        textarea.setSelectionRange(start + 2, start + 2);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    textarea.addEventListener('blur', () => {
      setTimeout(() => {
        if (activeTextarea === textarea && document.activeElement !== textarea) {
          close();
        }
      }, 120);
    });
  }

  return { attach, close };
})();
