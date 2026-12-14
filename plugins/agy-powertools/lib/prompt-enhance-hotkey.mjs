export const DEFAULT_PROMPT_ENHANCE_HOTKEY = 'Alt+Shift+E';

const PE_HOTKEY_MODIFIER_ORDER = Object.freeze(['Ctrl', 'Alt', 'Shift', 'Meta']);
const PE_HOTKEY_MAC_DISPLAY_ORDER = Object.freeze(['Ctrl', 'Alt', 'Meta', 'Shift']);
const PE_HOTKEY_MODIFIER_ALIASES = Object.freeze({
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: 'Alt',
  option: 'Alt',
  opt: 'Alt',
  shift: 'Shift',
  meta: 'Meta',
  cmd: 'Meta',
  command: 'Meta',
  super: 'Meta',
  win: 'Meta',
  os: 'Meta'
});
const PE_HOTKEY_EVENT_MODIFIER_KEYS = new Set([
  'control', 'alt', 'shift', 'meta', 'altgraph', 'os'
]);
const PE_HOTKEY_PUNCTUATION_KEYS = new Set([
  '-', '=', '[', ']', '\\', ';', "'", '`', ',', '.', '/'
]);
const PE_HOTKEY_CODE_TO_PUNCTUATION = Object.freeze({
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Backquote: '`',
  Comma: ',',
  Period: '.',
  Slash: '/'
});
const PE_HOTKEY_CODE_ALIAS_LOWER = Object.freeze(
  Object.fromEntries(Object.entries(PE_HOTKEY_CODE_TO_PUNCTUATION).map(([k, v]) => [k.toLowerCase(), v]))
);
const PE_HOTKEY_FORBIDDEN_KEYS = new Set([
  'enter', 'return', 'escape', 'esc', 'tab', 'backspace', 'delete', 'del',
  'space', 'spacebar', ' ',
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'up', 'down', 'left', 'right',
  'home', 'end', 'pageup', 'pagedown', 'insert',
  'capslock', 'numlock', 'scrolllock', 'printscreen', 'pause', 'contextmenu',
  'dead', 'process', 'unidentified'
]);
const PE_HOTKEY_RESERVED_COMBOS = new Set([
  'Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+A', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+W', 'Ctrl+R', 'Ctrl+Q',
  'Meta+C', 'Meta+V', 'Meta+X', 'Meta+A', 'Meta+Z', 'Meta+Y', 'Meta+W', 'Meta+R', 'Meta+Q',
  'Alt+F4'
]);
const PE_HOTKEY_CONTROL_RE = /[\x00-\x1f\x7f]/;
const PE_HOTKEY_FUNCTION_KEY_RE = /^F(?:[1-9]|1[0-2])$/;

function normalizeHotkeyKeyToken(rawToken) {
  const token = String(rawToken || '').trim();
  if (!token) return { ok: false, reason: 'invalid' };
  const lower = token.toLowerCase();
  if (PE_HOTKEY_FORBIDDEN_KEYS.has(lower)) return { ok: false, reason: 'unsupported-key' };
  if (/^[a-zA-Z]$/.test(token)) return { ok: true, key: token.toUpperCase() };
  if (/^[0-9]$/.test(token)) return { ok: true, key: token };
  if (/^f([1-9]|1[0-2])$/i.test(token)) return { ok: true, key: `F${token.slice(1)}` };
  if (/^key([a-z])$/i.test(token)) return { ok: true, key: token.slice(3).toUpperCase() };
  if (/^digit([0-9])$/i.test(token)) return { ok: true, key: token.slice(5) };
  if (PE_HOTKEY_PUNCTUATION_KEYS.has(token)) return { ok: true, key: token };
  if (Object.hasOwn(PE_HOTKEY_CODE_ALIAS_LOWER, lower)) {
    return { ok: true, key: PE_HOTKEY_CODE_ALIAS_LOWER[lower] };
  }
  return { ok: false, reason: 'unsupported-key' };
}

export function validatePromptEnhanceHotkey(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: 'invalid' };
  if (raw.length > 64 || PE_HOTKEY_CONTROL_RE.test(raw)) return { ok: false, reason: 'invalid' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };

  const parts = trimmed.split('+');
  const mods = new Set();
  let mainKey = '';
  for (const part of parts) {
    const token = part.trim();
    if (!token) return { ok: false, reason: 'invalid' };
    const lower = token.toLowerCase();
    if (Object.hasOwn(PE_HOTKEY_MODIFIER_ALIASES, lower)) {
      const canonicalMod = PE_HOTKEY_MODIFIER_ALIASES[lower];
      if (mods.has(canonicalMod)) return { ok: false, reason: 'invalid' };
      mods.add(canonicalMod);
      continue;
    }
    if (mainKey) return { ok: false, reason: 'invalid' };
    const parsedKey = normalizeHotkeyKeyToken(token);
    if (!parsedKey.ok) return { ok: false, reason: parsedKey.reason };
    mainKey = parsedKey.key;
  }

  if (!mainKey) return { ok: false, reason: 'invalid' };
  if (mods.size === 0) return { ok: false, reason: 'modifier-required' };

  const isFunctionKey = PE_HOTKEY_FUNCTION_KEY_RE.test(mainKey);
  if (!isFunctionKey && mods.size === 1 && mods.has('Shift')) {
    return { ok: false, reason: 'modifier-required' };
  }

  const orderedMods = PE_HOTKEY_MODIFIER_ORDER.filter(mod => mods.has(mod));
  const canonical = `${orderedMods.join('+')}+${mainKey}`;
  if (PE_HOTKEY_RESERVED_COMBOS.has(canonical)) {
    return { ok: false, reason: 'reserved' };
  }
  return { ok: true, value: canonical };
}

export function normalizePromptEnhanceHotkey(raw) {
  const result = validatePromptEnhanceHotkey(raw);
  return result.ok ? result.value : null;
}

export function isValidPromptEnhanceHotkey(raw) {
  return typeof raw === 'string' && normalizePromptEnhanceHotkey(raw) !== null;
}

export function parsePromptEnhanceHotkey(raw) {
  const canonical = normalizePromptEnhanceHotkey(raw);
  if (!canonical) return null;
  const parts = canonical.split('+');
  const key = parts[parts.length - 1];
  const modSet = new Set(parts.slice(0, -1));
  return {
    canonical,
    ctrl: modSet.has('Ctrl'),
    alt: modSet.has('Alt'),
    shift: modSet.has('Shift'),
    meta: modSet.has('Meta'),
    key
  };
}

function isMacHotkeyPlatform(platform) {
  if (typeof platform === 'string' && platform) return platform === 'darwin';
  if (typeof globalThis.__agyPlatform === 'string' && globalThis.__agyPlatform) {
    return globalThis.__agyPlatform === 'darwin';
  }
  const nav = globalThis.navigator;
  return /(?:Mac|iPhone|iPad)/i.test(`${nav?.platform || ''} ${nav?.userAgent || ''}`);
}

export function formatPromptEnhanceHotkey(raw, platform = '') {
  const parsed = parsePromptEnhanceHotkey(raw);
  if (!parsed) return '';
  const isMac = isMacHotkeyPlatform(platform);
  if (!isMac) return parsed.canonical;
  const labels = [];
  for (const mod of PE_HOTKEY_MAC_DISPLAY_ORDER) {
    if (mod === 'Ctrl' && parsed.ctrl) labels.push('Ctrl');
    else if (mod === 'Alt' && parsed.alt) labels.push('Option');
    else if (mod === 'Meta' && parsed.meta) labels.push('Cmd');
    else if (mod === 'Shift' && parsed.shift) labels.push('Shift');
  }
  labels.push(parsed.key);
  return labels.join('+');
}

function extractPromptEnhanceHotkeyKeyFromEvent(event) {
  const rawKey = typeof event?.key === 'string' ? event.key : '';
  const rawCode = typeof event?.code === 'string' ? event.code : '';
  const lowerKey = rawKey.toLowerCase();

  if (PE_HOTKEY_EVENT_MODIFIER_KEYS.has(lowerKey)) {
    return { kind: 'modifier' };
  }

  // Prefer clean ASCII key values (respects Dvorak/AZERTY layouts when not distorted by Alt/Shift).
  if (/^[a-zA-Z]$/.test(rawKey)) return { kind: 'key', key: rawKey.toUpperCase() };
  if (/^[0-9]$/.test(rawKey)) return { kind: 'key', key: rawKey };
  if (/^f([1-9]|1[0-2])$/i.test(rawKey)) return { kind: 'key', key: `F${rawKey.slice(1)}` };
  if (PE_HOTKEY_PUNCTUATION_KEYS.has(rawKey)) return { kind: 'key', key: rawKey };

  // Fallback to physical event.code (essential on macOS Option+letter dead/accented chars & Shift+digit).
  if (/^Key([A-Z])$/.test(rawCode)) return { kind: 'key', key: rawCode.slice(3) };
  if (/^Digit([0-9])$/.test(rawCode)) return { kind: 'key', key: rawCode.slice(5) };
  if (/^F([1-9]|1[0-2])$/.test(rawCode)) return { kind: 'key', key: rawCode };
  if (Object.hasOwn(PE_HOTKEY_CODE_TO_PUNCTUATION, rawCode)) {
    return { kind: 'key', key: PE_HOTKEY_CODE_TO_PUNCTUATION[rawCode] };
  }

  return { kind: 'unsupported' };
}

export function capturePromptEnhanceHotkeyEvent(event) {
  if (!event || typeof event !== 'object') return { status: 'invalid', reason: 'invalid' };
  const ctrl = Boolean(event.ctrlKey);
  const alt = Boolean(event.altKey);
  const shift = Boolean(event.shiftKey);
  const meta = Boolean(event.metaKey);
  const rawKey = typeof event.key === 'string' ? event.key : '';

  if ((rawKey === 'Escape' || rawKey === 'Esc' || event.code === 'Escape') && !ctrl && !alt && !shift && !meta) {
    return { status: 'cancel' };
  }

  const extracted = extractPromptEnhanceHotkeyKeyFromEvent(event);
  if (extracted.kind === 'modifier') return { status: 'modifier-only' };
  if (extracted.kind !== 'key') return { status: 'invalid', reason: 'unsupported-key' };

  const parts = [];
  if (ctrl) parts.push('Ctrl');
  if (alt) parts.push('Alt');
  if (shift) parts.push('Shift');
  if (meta) parts.push('Meta');
  parts.push(extracted.key);

  const res = validatePromptEnhanceHotkey(parts.join('+'));
  return res.ok
    ? { status: 'valid', value: res.value }
    : { status: 'invalid', reason: res.reason };
}

export function matchPromptEnhanceHotkey(event, hotkey) {
  if (!event || typeof event !== 'object') return false;
  const parsed = parsePromptEnhanceHotkey(hotkey);
  if (!parsed) return false;
  if (
    Boolean(event.ctrlKey) !== parsed.ctrl ||
    Boolean(event.altKey) !== parsed.alt ||
    Boolean(event.shiftKey) !== parsed.shift ||
    Boolean(event.metaKey) !== parsed.meta
  ) {
    return false;
  }
  const extracted = extractPromptEnhanceHotkeyKeyFromEvent(event);
  return extracted.kind === 'key' && extracted.key === parsed.key;
}
