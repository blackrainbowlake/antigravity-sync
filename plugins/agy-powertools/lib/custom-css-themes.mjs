import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { atomicWriteFile, atomicWriteJson } from './atomic-fs.mjs';

export const CUSTOM_CSS_MAX_BYTES = 256 * 1024;
export const CUSTOM_CSS_THEMES_MAX_COUNT = 50;
export const CUSTOM_CSS_THEME_NAME_MAX_CHARS = 40;
export const THEME_INDEX_MAX_BYTES = 64 * 1024;
export const DEFAULT_CSS_THEME_ID = 'default';
export const CUSTOM_CSS_THEME_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const WINDOWS_RESERVED_DEVICE_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

const LIGHT_SCOPE_SELECTOR = ':root, body, body[data-agy-theme] {';
const DARK_SCOPE_SELECTOR = ':root.dark, :root.dark body, :root.dark body[data-agy-theme], body.dark, body[data-agy-theme].dark {';
const LEGACY_DARK_SCOPE_SELECTOR = ':root.dark, body.dark, body[data-agy-theme].dark {';

const WARM_PAPER_CSS = [
  LIGHT_SCOPE_SELECTOR,
  '  --background: #FAF7F2 !important;',
  '  --foreground: #2A2520 !important;',
  '  --card: #FFFFFF !important;',
  '  --card-foreground: #2A2520 !important;',
  '  --card-border: #E6DDD0 !important;',
  '  --card-edge: #D9CEBE !important;',
  '  --popover: #FFFDF9 !important;',
  '  --popover-foreground: #2A2520 !important;',
  '  --sidebar: #F2EDE4 !important;',
  '  --sidebar-foreground: #322C26 !important;',
  '  --sidebar-secondary: #EAE2D6 !important;',
  '  --sidebar-muted: #E6DDD0 !important;',
  '  --sidebar-accent: #E8DFD2 !important;',
  '  --sidebar-border: #DFD5C6 !important;',
  '  --secondary: #EFE8DC !important;',
  '  --secondary-foreground: #3B342C !important;',
  '  --muted: #F1EBE1 !important;',
  '  --muted-foreground: #6E655A !important;',
  '  --accent: #EAE1D3 !important;',
  '  --accent-foreground: #2A2520 !important;',
  '  --border: #E2D9CB !important;',
  '  --input: #D8CEBF !important;',
  '  --primary: #D97757 !important;',
  '  --primary-foreground: #FFFDF9 !important;',
  '  --ring: #D97757 !important;',
  '  --onyx-frame: #F2EDE4 !important;',
  '  --onyx-well: #EFE9DF !important;',
  '  --onyx-raised: #FFFFFF !important;',
  '  --onyx-selected: #E6DDD0 !important;',
  '  --onyx-key: #E2D8C8 !important;',
  '}',
  DARK_SCOPE_SELECTOR,
  '  --background: #24221E !important;',
  '  --foreground: #EFE9DF !important;',
  '  --card: #2C2924 !important;',
  '  --card-foreground: #EFE9DF !important;',
  '  --card-border: #3E3931 !important;',
  '  --card-edge: #4A443B !important;',
  '  --popover: #302C27 !important;',
  '  --popover-foreground: #EFE9DF !important;',
  '  --sidebar: #1B1916 !important;',
  '  --sidebar-foreground: #E5DDD2 !important;',
  '  --sidebar-secondary: #26231F !important;',
  '  --sidebar-muted: #2B2722 !important;',
  '  --sidebar-accent: #312D27 !important;',
  '  --sidebar-border: #38332C !important;',
  '  --secondary: #302C26 !important;',
  '  --secondary-foreground: #E2DACF !important;',
  '  --muted: #2B2822 !important;',
  '  --muted-foreground: #A69C8F !important;',
  '  --accent: #35302A !important;',
  '  --accent-foreground: #EFE9DF !important;',
  '  --border: #3C372F !important;',
  '  --input: #474138 !important;',
  '  --primary: #D98A63 !important;',
  '  --primary-foreground: #1B1916 !important;',
  '  --ring: #D98A63 !important;',
  '  --onyx-frame: #1B1916 !important;',
  '  --onyx-well: #201E1A !important;',
  '  --onyx-raised: #2C2924 !important;',
  '  --onyx-selected: #38332C !important;',
  '  --onyx-key: #3D372F !important;',
  '}'
].join('\n');

const MORANDI_CSS = [
  LIGHT_SCOPE_SELECTOR,
  '  --background: #EFF3F1 !important;',
  '  --foreground: #222B2A !important;',
  '  --card: #F8FAF9 !important;',
  '  --card-foreground: #222B2A !important;',
  '  --card-border: #D2DDD8 !important;',
  '  --card-edge: #C3D0CA !important;',
  '  --popover: #FAFDFB !important;',
  '  --popover-foreground: #222B2A !important;',
  '  --sidebar: #E3E9E6 !important;',
  '  --sidebar-foreground: #293332 !important;',
  '  --sidebar-secondary: #D8E1DD !important;',
  '  --sidebar-muted: #D5DFDA !important;',
  '  --sidebar-accent: #D7E1DC !important;',
  '  --sidebar-border: #CBD6D1 !important;',
  '  --secondary: #DFE7E3 !important;',
  '  --secondary-foreground: #2E3A38 !important;',
  '  --muted: #E3EBE7 !important;',
  '  --muted-foreground: #5C6B68 !important;',
  '  --accent: #D8E2DD !important;',
  '  --accent-foreground: #222B2A !important;',
  '  --border: #CFDAD5 !important;',
  '  --input: #C4D1CB !important;',
  '  --primary: #5A7D7C !important;',
  '  --primary-foreground: #F8FAF9 !important;',
  '  --ring: #5A7D7C !important;',
  '  --onyx-frame: #E3E9E6 !important;',
  '  --onyx-well: #E0E7E4 !important;',
  '  --onyx-raised: #F8FAF9 !important;',
  '  --onyx-selected: #D4DFDA !important;',
  '  --onyx-key: #CEDAD4 !important;',
  '}',
  DARK_SCOPE_SELECTOR,
  '  --background: #181D20 !important;',
  '  --foreground: #E3EAEB !important;',
  '  --card: #20262A !important;',
  '  --card-foreground: #E3EAEB !important;',
  '  --card-border: #313B40 !important;',
  '  --card-edge: #3D494F !important;',
  '  --popover: #242B30 !important;',
  '  --popover-foreground: #E3EAEB !important;',
  '  --sidebar: #121619 !important;',
  '  --sidebar-foreground: #D7E0E2 !important;',
  '  --sidebar-secondary: #1B2125 !important;',
  '  --sidebar-muted: #1E2529 !important;',
  '  --sidebar-accent: #252E33 !important;',
  '  --sidebar-border: #2B353A !important;',
  '  --secondary: #22292E !important;',
  '  --secondary-foreground: #D5DFE1 !important;',
  '  --muted: #1E2529 !important;',
  '  --muted-foreground: #8FA0A6 !important;',
  '  --accent: #273036 !important;',
  '  --accent-foreground: #E3EAEB !important;',
  '  --border: #2F393F !important;',
  '  --input: #39454C !important;',
  '  --primary: #7BA6A8 !important;',
  '  --primary-foreground: #121619 !important;',
  '  --ring: #7BA6A8 !important;',
  '  --onyx-frame: #121619 !important;',
  '  --onyx-well: #151A1D !important;',
  '  --onyx-raised: #20262A !important;',
  '  --onyx-selected: #2A343A !important;',
  '  --onyx-key: #313C43 !important;',
  '}'
].join('\n');

const PIXEL_MASCOTS_CSS = `/* ==========================================================================
   输入框顶部像素三玩偶（从左到右：Claude / Codex / Gemini）+ 思考态 60fps 动效
   原始样式由 @FantasticSkyBaby 创作
   ========================================================================== */

/* 确保输入框允许玩偶超出顶边显示，不改变输入框本身外观 */
.surface-composer-card {
  position: relative !important;
  overflow: visible !important;
}

/* 待机态：轻柔呼吸浮动 */
@keyframes op-idle-bob {
  0%, 100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -2.5px, 0);
  }
}

/* 思考/回答态（高刷 90Hz/120Hz 纯 GPU 合成动画，零重绘）：Claude 活力弹跳 */
@keyframes op-claude-think {
  0%, 100% {
    transform: translate3d(0, 0, 0) scale3d(1, 1, 1) rotate3d(0, 0, 1, 0deg);
  }
  15% {
    transform: translate3d(0, 1.8px, 0) scale3d(1.07, 0.92, 1) rotate3d(0, 0, 1, -2.2deg);
  }
  40% {
    transform: translate3d(0, -7.5px, 0) scale3d(0.95, 1.06, 1) rotate3d(0, 0, 1, 3.2deg);
  }
  60% {
    transform: translate3d(0, -0.8px, 0) scale3d(1.04, 0.96, 1) rotate3d(0, 0, 1, -2.6deg);
  }
  80% {
    transform: translate3d(0, -4.2px, 0) scale3d(0.98, 1.03, 1) rotate3d(0, 0, 1, 1.8deg);
  }
}

/* 思考/回答态（高刷 90Hz/120Hz 纯 GPU 合成动画，零重绘）：Codex & Gemini 错峰律动 */
@keyframes op-duo-think {
  0%, 100% {
    transform: translate3d(0, 0, 0) scale3d(1, 1, 1) rotate3d(0, 0, 1, 0deg);
  }
  22% {
    transform: translate3d(0, -7px, 0) scale3d(0.96, 1.05, 1) rotate3d(0, 0, 1, -2.6deg);
  }
  48% {
    transform: translate3d(0, 1.5px, 0) scale3d(1.06, 0.93, 1) rotate3d(0, 0, 1, 0deg);
  }
  74% {
    transform: translate3d(0, -5.2px, 0) scale3d(0.98, 1.03, 1) rotate3d(0, 0, 1, 2.6deg);
  }
}

/* 1. 左：Claude（现有玩偶外观不变） */
.surface-composer-card::after {
  content: "";
  position: absolute;
  right: 138px;
  bottom: calc(100% - 7px);
  width: 56px;
  height: 70px;
  z-index: 8;
  pointer-events: none;
  image-rendering: pixelated;
  transform-origin: center bottom;
  backface-visibility: hidden;
  will-change: transform;
  background-repeat: no-repeat;
  background-position: center bottom;
  background-size: contain;
  filter: drop-shadow(0 0 10px rgba(155, 114, 203, 0.35));
  animation: op-idle-bob 2.8s ease-in-out infinite;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 20' shape-rendering='crispEdges'%3E%3Crect x='4' y='1' width='2' height='2' fill='%239B72CB'/%3E%3Crect x='10' y='1' width='2' height='2' fill='%239B72CB'/%3E%3Crect x='4' y='3' width='8' height='5' fill='%238B5CF6'/%3E%3Crect x='5' y='4' width='6' height='1' fill='%23A78BFA'/%3E%3Crect x='5' y='5' width='1' height='2' fill='%2311131A'/%3E%3Crect x='10' y='5' width='1' height='2' fill='%2311131A'/%3E%3Crect x='7' y='6' width='2' height='1' fill='%23F472B6'/%3E%3Crect x='3' y='8' width='10' height='2' fill='%235CC6FC'/%3E%3Crect x='4' y='9' width='8' height='1' fill='%23F472B6'/%3E%3Crect x='5' y='10' width='6' height='1' fill='%23FBBF24'/%3E%3Crect x='7' y='11' width='2' height='1' fill='%23FBBF24'/%3E%3Crect x='2' y='12' width='2' height='3' fill='%23E06D53'/%3E%3Crect x='12' y='12' width='2' height='3' fill='%23E06D53'/%3E%3Crect x='4' y='12' width='8' height='5' fill='%23E06D53'/%3E%3Crect x='5' y='12' width='6' height='1' fill='%23F28B72'/%3E%3Crect x='5' y='14' width='1' height='2' fill='%231A1822'/%3E%3Crect x='10' y='14' width='1' height='2' fill='%231A1822'/%3E%3Crect x='5' y='17' width='1' height='2' fill='%23C85A42'/%3E%3Crect x='7' y='17' width='1' height='2' fill='%23C85A42'/%3E%3Crect x='9' y='17' width='1' height='2' fill='%23C85A42'/%3E%3Crect x='11' y='17' width='1' height='2' fill='%23C85A42'/%3E%3C/svg%3E");
}

/* 2. 中：Codex + 右：Gemini */
.surface-composer-card::before {
  content: "";
  position: absolute;
  right: 18px;
  bottom: calc(100% - 7px);
  width: 112px;
  height: 58px;
  z-index: 8;
  pointer-events: none;
  image-rendering: pixelated;
  transform-origin: center bottom;
  backface-visibility: hidden;
  will-change: transform;
  background-repeat: no-repeat, no-repeat;
  background-position: 4px bottom, right bottom;
  background-size: 48px 49px, 52px 56px;
  filter: drop-shadow(0 0 8px rgba(92, 198, 252, 0.35));
  animation: op-idle-bob 3.1s ease-in-out -1.1s infinite;
  background-image:
    /* 中：Codex（复古街机风像素小幽灵：薄荷白 -> 翡翠绿渐变 + 灵动大眼 + 波浪裙摆） */
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'%3E%3Crect x='5' y='1' width='6' height='1' fill='%23A7F3D0'/%3E%3Crect x='3' y='2' width='10' height='1' fill='%236EE7B7'/%3E%3Crect x='2' y='3' width='12' height='2' fill='%2334D399'/%3E%3Crect x='4' y='2' width='2' height='1' fill='%23ECFDF5'/%3E%3Crect x='3' y='3' width='1' height='1' fill='%23ECFDF5'/%3E%3Crect x='1' y='5' width='14' height='3' fill='%2334D399'/%3E%3Crect x='1' y='8' width='14' height='3' fill='%2310A37F'/%3E%3Crect x='1' y='11' width='14' height='2' fill='%23059669'/%3E%3Crect x='3' y='5' width='3' height='4' fill='%23FFFFFF'/%3E%3Crect x='4' y='6' width='2' height='2' fill='%230F172A'/%3E%3Crect x='9' y='5' width='3' height='4' fill='%23FFFFFF'/%3E%3Crect x='10' y='6' width='2' height='2' fill='%230F172A'/%3E%3Crect x='1' y='13' width='3' height='1' fill='%23047857'/%3E%3Crect x='6' y='13' width='4' height='1' fill='%23047857'/%3E%3Crect x='12' y='13' width='3' height='1' fill='%23047857'/%3E%3Crect x='1' y='14' width='2' height='1' fill='%23047857'/%3E%3Crect x='7' y='14' width='2' height='1' fill='%23047857'/%3E%3Crect x='13' y='14' width='2' height='1' fill='%23047857'/%3E%3C/svg%3E"),
    /* 右：Gemini（Google 官方四芒星 Sparkle 像素玩偶） */
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'%3E%3Crect x='7' y='0' width='2' height='2' fill='%23FFFFFF'/%3E%3Crect x='6' y='2' width='4' height='2' fill='%235CC6FC'/%3E%3Crect x='5' y='4' width='6' height='1' fill='%234285F4'/%3E%3Crect x='3' y='5' width='10' height='1' fill='%234285F4'/%3E%3Crect x='1' y='6' width='14' height='2' fill='%235CC6FC'/%3E%3Crect x='0' y='7' width='16' height='1' fill='%239B72CB'/%3E%3Crect x='3' y='8' width='10' height='2' fill='%234285F4'/%3E%3Crect x='5' y='10' width='6' height='2' fill='%239B72CB'/%3E%3Crect x='6' y='12' width='4' height='1' fill='%23C084FC'/%3E%3Crect x='7' y='13' width='2' height='1' fill='%23F472B6'/%3E%3Crect x='6' y='6' width='1' height='2' fill='%230F172A'/%3E%3Crect x='9' y='6' width='1' height='2' fill='%230F172A'/%3E%3Crect x='7' y='5' width='2' height='1' fill='%23FFFFFF'/%3E%3Crect x='5' y='14' width='2' height='2' fill='%237C5CBF'/%3E%3Crect x='9' y='14' width='2' height='2' fill='%237C5CBF'/%3E%3C/svg%3E");
}

/* 思考态背光色环：Claude 专属多色循环（橘蟹红 -> 琥珀金 -> 极光紫 -> 冰蓝 -> 珊瑚粉） */
@keyframes op-claude-glow {
  0%, 100% {
    filter: drop-shadow(0 0 12px rgba(224, 109, 83, 0.85));
  }
  20% {
    filter: drop-shadow(0 0 14px rgba(251, 188, 4, 0.85));
  }
  40% {
    filter: drop-shadow(0 0 15px rgba(155, 114, 203, 0.9));
  }
  60% {
    filter: drop-shadow(0 0 14px rgba(92, 198, 252, 0.88));
  }
  80% {
    filter: drop-shadow(0 0 14px rgba(244, 114, 182, 0.85));
  }
}

/* 思考态背光色环：Codex & Gemini 专属多色循环（翡翠绿 -> 薄荷绿 -> 钴蓝 -> 冰蓝 -> 鸢尾紫 -> 星辰粉） */
@keyframes op-duo-glow {
  0%, 100% {
    filter: drop-shadow(0 0 13px rgba(16, 163, 127, 0.88));
  }
  18% {
    filter: drop-shadow(0 0 14px rgba(52, 211, 153, 0.88));
  }
  36% {
    filter: drop-shadow(0 0 15px rgba(66, 133, 244, 0.9));
  }
  54% {
    filter: drop-shadow(0 0 15px rgba(92, 198, 252, 0.9));
  }
  72% {
    filter: drop-shadow(0 0 15px rgba(155, 114, 203, 0.9));
  }
  88% {
    filter: drop-shadow(0 0 14px rgba(244, 114, 182, 0.85));
  }
}

/* 3. 回答/思考状态自动触发高刷律动 + 玩偶专属多色背光循环 */
.surface-composer-card:has([data-testid="input-cancel-button"])::after {
  animation:
    op-claude-think 0.62s cubic-bezier(0.22, 0.85, 0.3, 1) infinite,
    op-claude-glow 2.4s linear infinite;
}

.surface-composer-card:has([data-testid="input-cancel-button"])::before {
  animation:
    op-duo-think 0.66s cubic-bezier(0.22, 0.85, 0.3, 1) -0.2s infinite,
    op-duo-glow 2.8s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .surface-composer-card::before,
  .surface-composer-card::after,
  .surface-composer-card:has([data-testid="input-cancel-button"])::before,
  .surface-composer-card:has([data-testid="input-cancel-button"])::after {
    animation: none;
    will-change: auto;
  }
}`;

const LEGACY_BUILTIN_PRESET_CSS = Object.freeze({
  'warm-paper': WARM_PAPER_CSS.replace(DARK_SCOPE_SELECTOR, LEGACY_DARK_SCOPE_SELECTOR),
  morandi: MORANDI_CSS.replace(DARK_SCOPE_SELECTOR, LEGACY_DARK_SCOPE_SELECTOR)
});

export const BUILTIN_CSS_THEMES = Object.freeze({
  default: Object.freeze({
    id: 'default',
    builtin: true,
    isDefault: true,
    css: ''
  }),
  'warm-paper': Object.freeze({
    id: 'warm-paper',
    builtin: true,
    isDefault: false,
    css: WARM_PAPER_CSS
  }),
  morandi: Object.freeze({
    id: 'morandi',
    builtin: true,
    isDefault: false,
    css: MORANDI_CSS
  }),
  'pixel-mascots': Object.freeze({
    id: 'pixel-mascots',
    builtin: true,
    isDefault: false,
    css: PIXEL_MASCOTS_CSS
  })
});

export const BUILTIN_CSS_THEME_IDS = Object.freeze(Object.keys(BUILTIN_CSS_THEMES));
export const BUILTIN_CSS_PRESET_IDS = Object.freeze(BUILTIN_CSS_THEME_IDS.filter(id => !BUILTIN_CSS_THEMES[id].isDefault));

export function normalizeCustomCss(css) {
  return typeof css === 'string' ? css.replaceAll('\r\n', '\n').toWellFormed() : '';
}

export function isValidCustomCssThemeId(id) {
  return typeof id === 'string' && CUSTOM_CSS_THEME_ID_RE.test(id) && !WINDOWS_RESERVED_DEVICE_RE.test(id);
}

export function isBuiltinCssThemeId(id) {
  return typeof id === 'string' && Object.hasOwn(BUILTIN_CSS_THEMES, id);
}

export function isValidUserCustomCssThemeId(id) {
  return isValidCustomCssThemeId(id) && !isBuiltinCssThemeId(id);
}

export function customCssThemesDir(dataDir) {
  return join(dataDir, 'themes');
}

export function customCssThemesIndexPath(dataDir) {
  return join(customCssThemesDir(dataDir), 'index.json');
}

export function customCssThemePath(dataDir, themeId = DEFAULT_CSS_THEME_ID) {
  if (!isValidCustomCssThemeId(themeId)) {
    throw new Error('Invalid custom CSS theme ID');
  }
  if (themeId === DEFAULT_CSS_THEME_ID) {
    return join(dataDir, 'custom.css');
  }
  const themesDir = customCssThemesDir(dataDir);
  const filePath = join(themesDir, `${themeId}.css`);
  if (dirname(resolve(filePath)) !== resolve(themesDir)) {
    throw new Error('Invalid custom CSS theme path');
  }
  return filePath;
}

function inspectThemesDir(dataDir) {
  const dirPath = customCssThemesDir(dataDir);
  const st = lstatSync(dirPath, { throwIfNoEntry: false });
  if (!st) return { status: 'missing', path: dirPath };
  if (st.isSymbolicLink()) return { status: 'symlink', path: dirPath };
  if (!st.isDirectory()) return { status: 'not-dir', path: dirPath };
  return { status: 'ok', path: dirPath, stat: st };
}

function ensureSafeThemesDir(dataDir) {
  const before = inspectThemesDir(dataDir);
  if (before.status === 'symlink') {
    throw new Error('Custom CSS themes directory must not be a symbolic link');
  }
  if (before.status === 'not-dir') {
    throw new Error('Custom CSS themes path must be a directory');
  }
  if (before.status === 'missing') {
    mkdirSync(before.path, { recursive: true });
    const after = inspectThemesDir(dataDir);
    if (after.status === 'symlink') {
      throw new Error('Custom CSS themes directory must not be a symbolic link');
    }
    if (after.status !== 'ok') {
      throw new Error('Custom CSS themes path must be a directory');
    }
  }
  return before.path;
}

function readFileSafe(filePath, maxBytes = CUSTOM_CSS_MAX_BYTES) {
  let fd;
  try {
    const before = lstatSync(filePath, { throwIfNoEntry: false });
    if (!before) return { status: 'missing', content: '' };
    if (before.isSymbolicLink() || !before.isFile()) {
      return { status: 'invalid', reason: before.isSymbolicLink() ? 'symlink' : 'not-file', content: '' };
    }
    fd = openSync(filePath, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    const st = fstatSync(fd);
    if (!st.isFile() || st.size > maxBytes) {
      return { status: 'invalid', reason: st.size > maxBytes ? 'oversized' : 'not-file', content: '' };
    }
    // Windows lacks O_NOFOLLOW; re-verify path and opened inode/device before reading.
    const after = lstatSync(filePath, { throwIfNoEntry: false });
    if (!after || after.isSymbolicLink() || !after.isFile() ||
        [before, after].some(entry => entry.dev !== st.dev || entry.ino !== st.ino)) {
      return { status: 'invalid', reason: 'changed', content: '' };
    }
    const buffer = Buffer.allocUnsafe(maxBytes + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const count = readSync(fd, buffer, bytes, buffer.length - bytes, null);
      if (count === 0) break;
      bytes += count;
    }
    if (bytes > maxBytes) {
      return { status: 'invalid', reason: 'oversized', content: '' };
    }
    return { status: 'ok', content: buffer.toString('utf8', 0, bytes) };
  } catch (err) {
    if (err?.code === 'ENOENT') return { status: 'missing', content: '' };
    return { status: 'invalid', reason: err?.code || 'error', content: '' };
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function writeCssFileSafe(dataDir, themeId, css) {
  if (typeof css !== 'string') throw new TypeError('Custom CSS must be a string');
  const normalized = normalizeCustomCss(css);
  const bytes = Buffer.byteLength(normalized, 'utf8');
  if (bytes > CUSTOM_CSS_MAX_BYTES) throw new Error('Custom CSS exceeds 256 KB limit');
  const filePath = customCssThemePath(dataDir, themeId);
  if (themeId !== DEFAULT_CSS_THEME_ID) {
    const themesDir = ensureSafeThemesDir(dataDir);
    if (dirname(resolve(filePath)) !== resolve(themesDir)) {
      throw new Error('Invalid custom CSS theme path');
    }
  }
  const st = lstatSync(filePath, { throwIfNoEntry: false });
  if (st?.isSymbolicLink()) {
    throw new Error('Custom CSS path must not be a symbolic link');
  }
  if (st && !st.isFile()) {
    throw new Error('Custom CSS path must be a regular file');
  }
  atomicWriteFile(filePath, normalized);
  return { css: normalized, path: filePath, bytes };
}

function validateThemeName(rawName) {
  if (typeof rawName !== 'string') throw new TypeError('Theme name must be a string');
  const trimmed = rawName.trim().toWellFormed();
  if (!trimmed) throw new Error('Theme name cannot be empty');
  if (CONTROL_CHARS_RE.test(trimmed)) throw new Error('Theme name contains invalid characters');
  if (trimmed.length > CUSTOM_CSS_THEME_NAME_MAX_CHARS) {
    throw new Error(`Theme name must be ${CUSTOM_CSS_THEME_NAME_MAX_CHARS} characters or fewer`);
  }
  return trimmed;
}

function isValidStoredThemeName(rawName) {
  if (typeof rawName !== 'string') return false;
  const trimmed = rawName.trim();
  return Boolean(trimmed) && trimmed.length <= CUSTOM_CSS_THEME_NAME_MAX_CHARS && !CONTROL_CHARS_RE.test(trimmed);
}

function readUserThemeEntries(dataDir) {
  const dirState = inspectThemesDir(dataDir);
  if (dirState.status !== 'ok') return [];
  const res = readFileSafe(customCssThemesIndexPath(dataDir), THEME_INDEX_MAX_BYTES);
  if (res.status !== 'ok') return [];
  let parsed;
  try {
    parsed = JSON.parse(res.content);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.themes)) return [];
  const seen = new Set();
  const entries = [];
  for (const raw of parsed.themes) {
    if (entries.length >= CUSTOM_CSS_THEMES_MAX_COUNT) break;
    if (!raw || typeof raw !== 'object') continue;
    const id = typeof raw.id === 'string' ? raw.id : '';
    if (!isValidUserCustomCssThemeId(id) || seen.has(id)) continue;
    if (!isValidStoredThemeName(raw.name)) continue;
    seen.add(id);
    entries.push({ id, name: raw.name.trim().toWellFormed() });
  }
  return entries;
}

function writeUserThemeEntries(dataDir, entries) {
  const themesDir = ensureSafeThemesDir(dataDir);
  const indexPath = join(themesDir, 'index.json');
  const st = lstatSync(indexPath, { throwIfNoEntry: false });
  if (st?.isSymbolicLink()) {
    throw new Error('Custom CSS theme index must not be a symbolic link');
  }
  if (st && !st.isFile()) {
    throw new Error('Custom CSS theme index must be a regular file');
  }
  atomicWriteJson(indexPath, {
    version: 1,
    themes: entries.map(({ id, name }) => ({ id, name }))
  });
}

function isLegacyBuiltinPresetCss(themeId, content) {
  const legacy = LEGACY_BUILTIN_PRESET_CSS[themeId];
  return Boolean(legacy && normalizeCustomCss(content) === normalizeCustomCss(legacy));
}

function isBuiltinPresetModified(dataDir, themeId) {
  if (!BUILTIN_CSS_PRESET_IDS.includes(themeId)) return false;
  const dirState = inspectThemesDir(dataDir);
  if (dirState.status !== 'ok') return false;
  const res = readFileSafe(customCssThemePath(dataDir, themeId), CUSTOM_CSS_MAX_BYTES);
  if (res.status !== 'ok') return false;
  const normalizedDisk = normalizeCustomCss(res.content);
  if (normalizedDisk === normalizeCustomCss(BUILTIN_CSS_THEMES[themeId].css)) return false;
  if (isLegacyBuiltinPresetCss(themeId, normalizedDisk)) return false;
  return true;
}

export function listCustomCssThemes(dataDir) {
  const builtins = BUILTIN_CSS_THEME_IDS.map(id => {
    const meta = BUILTIN_CSS_THEMES[id];
    return {
      id,
      name: '',
      builtin: true,
      isDefault: meta.isDefault,
      path: customCssThemePath(dataDir, id),
      modified: isBuiltinPresetModified(dataDir, id)
    };
  });
  const users = readUserThemeEntries(dataDir).map(({ id, name }) => ({
    id,
    name,
    builtin: false,
    isDefault: false,
    path: customCssThemePath(dataDir, id),
    modified: false
  }));
  return [...builtins, ...users];
}

export function resolveCustomCssTheme(dataDir, themeId = DEFAULT_CSS_THEME_ID) {
  const themes = listCustomCssThemes(dataDir);
  const requested = typeof themeId === 'string' && themeId ? themeId : DEFAULT_CSS_THEME_ID;
  const found = themes.find(item => item.id === requested);
  const active = found || themes[0];
  return {
    ...active,
    fallback: !found && requested !== DEFAULT_CSS_THEME_ID,
    themes
  };
}

export function loadThemeCss(dataDir, themeId = DEFAULT_CSS_THEME_ID, { materialize = false } = {}) {
  const resolved = resolveCustomCssTheme(dataDir, themeId);
  const activeId = resolved.id;
  const filePath = resolved.path;
  let css = '';
  let modified = false;

  if (activeId === DEFAULT_CSS_THEME_ID) {
    const res = readFileSafe(filePath, CUSTOM_CSS_MAX_BYTES);
    css = res.status === 'ok' ? res.content : '';
  } else if (resolved.builtin) {
    const builtinCss = BUILTIN_CSS_THEMES[activeId].css;
    const dirState = inspectThemesDir(dataDir);
    if (dirState.status === 'symlink' || dirState.status === 'not-dir') {
      css = '';
    } else if (dirState.status === 'missing') {
      css = builtinCss;
      if (materialize) {
        try {
          writeCssFileSafe(dataDir, activeId, builtinCss);
        } catch {}
      }
    } else {
      const res = readFileSafe(filePath, CUSTOM_CSS_MAX_BYTES);
      if (res.status === 'ok') {
        if (isLegacyBuiltinPresetCss(activeId, res.content)) {
          css = builtinCss;
          modified = false;
          try {
            writeCssFileSafe(dataDir, activeId, builtinCss);
          } catch {}
        } else {
          css = res.content;
          modified = normalizeCustomCss(css) !== normalizeCustomCss(builtinCss);
        }
      } else if (res.status === 'missing') {
        css = builtinCss;
        if (materialize) {
          try {
            writeCssFileSafe(dataDir, activeId, builtinCss);
          } catch {}
        }
      } else {
        css = '';
      }
    }
  } else {
    const dirState = inspectThemesDir(dataDir);
    if (dirState.status === 'ok') {
      const res = readFileSafe(filePath, CUSTOM_CSS_MAX_BYTES);
      css = res.status === 'ok' ? res.content : '';
    }
  }

  const builtinCss = resolved.builtin ? BUILTIN_CSS_THEMES[activeId].css : '';
  const themes = resolved.themes.map(item => (item.id === activeId ? { ...item, modified } : item));
  return {
    ok: true,
    themeId: activeId,
    theme: {
      id: activeId,
      name: resolved.name,
      builtin: resolved.builtin,
      isDefault: resolved.isDefault,
      path: filePath,
      modified
    },
    css,
    path: filePath,
    bytes: Buffer.byteLength(css, 'utf8'),
    maxBytes: CUSTOM_CSS_MAX_BYTES,
    modified,
    builtin: resolved.builtin,
    builtinCss,
    fallback: resolved.fallback,
    themes
  };
}

export function saveThemeCss(dataDir, themeId = DEFAULT_CSS_THEME_ID, css) {
  if (!isValidCustomCssThemeId(themeId)) {
    throw new Error('Invalid custom CSS theme ID');
  }
  const themes = listCustomCssThemes(dataDir);
  const existing = themes.find(item => item.id === themeId);
  if (!existing) {
    throw new Error('Custom CSS theme not found');
  }
  const written = writeCssFileSafe(dataDir, themeId, css);
  const builtinCss = existing.builtin ? BUILTIN_CSS_THEMES[themeId].css : '';
  const modified = BUILTIN_CSS_PRESET_IDS.includes(themeId)
    ? normalizeCustomCss(written.css) !== normalizeCustomCss(builtinCss)
    : false;
  const nextThemes = listCustomCssThemes(dataDir);
  return {
    ok: true,
    themeId,
    theme: {
      ...existing,
      modified
    },
    css: written.css,
    path: written.path,
    bytes: written.bytes,
    maxBytes: CUSTOM_CSS_MAX_BYTES,
    modified,
    builtin: existing.builtin,
    builtinCss,
    themes: nextThemes
  };
}

export function resetBuiltinThemeCss(dataDir, themeId) {
  if (!isBuiltinCssThemeId(themeId)) {
    throw new Error('Only built-in themes can be reset');
  }
  const builtinCss = BUILTIN_CSS_THEMES[themeId].css;
  const written = writeCssFileSafe(dataDir, themeId, builtinCss);
  const themes = listCustomCssThemes(dataDir);
  const meta = BUILTIN_CSS_THEMES[themeId];
  return {
    ok: true,
    themeId,
    theme: {
      id: themeId,
      name: '',
      builtin: true,
      isDefault: meta.isDefault,
      path: written.path,
      modified: false
    },
    css: written.css,
    path: written.path,
    bytes: written.bytes,
    maxBytes: CUSTOM_CSS_MAX_BYTES,
    modified: false,
    builtin: true,
    builtinCss,
    themes
  };
}

function generateUniqueThemeId(dataDir, name, existingIds) {
  const rawSlug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

  const isAvailable = candidate => {
    if (!isValidUserCustomCssThemeId(candidate) || existingIds.has(candidate)) return false;
    const p = customCssThemePath(dataDir, candidate);
    return !lstatSync(p, { throwIfNoEntry: false });
  };

  if (rawSlug) {
    const base = isValidUserCustomCssThemeId(rawSlug) ? rawSlug : `theme-${rawSlug}`.slice(0, 40);
    if (isAvailable(base)) return base;
    for (let i = 2; i < 1000; i++) {
      const candidate = `${base.slice(0, 42)}-${i}`;
      if (isAvailable(candidate)) return candidate;
    }
  }
  for (let i = 1; i < 10000; i++) {
    const candidate = `theme-${i}`;
    if (isAvailable(candidate)) return candidate;
  }
  throw new Error('Could not allocate unique theme ID');
}

export function createCustomCssTheme(dataDir, input) {
  const opts = typeof input === 'string' ? { name: input } : (input && typeof input === 'object' ? input : {});
  const name = validateThemeName(opts.name);
  ensureSafeThemesDir(dataDir);
  const indexPath = customCssThemesIndexPath(dataDir);
  if (lstatSync(indexPath, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('Custom CSS theme index must not be a symbolic link');
  }
  const existingEntries = readUserThemeEntries(dataDir);
  if (existingEntries.length >= CUSTOM_CSS_THEMES_MAX_COUNT) {
    throw new Error(`Custom theme limit reached (max ${CUSTOM_CSS_THEMES_MAX_COUNT})`);
  }
  const existingIds = new Set(existingEntries.map(e => e.id));
  let id;
  if (opts.id !== undefined) {
    if (isBuiltinCssThemeId(opts.id)) {
      throw new Error('Theme ID is reserved for built-in themes');
    }
    if (!isValidUserCustomCssThemeId(opts.id)) {
      throw new Error('Invalid custom CSS theme ID');
    }
    if (existingIds.has(opts.id)) {
      throw new Error('Custom CSS theme ID already exists');
    }
    id = opts.id;
  } else {
    id = generateUniqueThemeId(dataDir, name, existingIds);
  }
  const safeComment = name.replaceAll('*/', '* /');
  const initialCss = typeof opts.css === 'string' ? opts.css : `/* ${safeComment} */\n`;
  const written = writeCssFileSafe(dataDir, id, initialCss);
  try {
    writeUserThemeEntries(dataDir, [...existingEntries, { id, name }]);
  } catch (err) {
    try {
      const st = lstatSync(written.path, { throwIfNoEntry: false });
      if (st && !st.isSymbolicLink() && st.isFile()) unlinkSync(written.path);
    } catch {}
    throw err;
  }
  const themes = listCustomCssThemes(dataDir);
  return {
    ok: true,
    themeId: id,
    theme: {
      id,
      name,
      builtin: false,
      isDefault: false,
      path: written.path,
      modified: false
    },
    css: written.css,
    path: written.path,
    bytes: written.bytes,
    maxBytes: CUSTOM_CSS_MAX_BYTES,
    modified: false,
    builtin: false,
    builtinCss: '',
    themes
  };
}

export function validateUserCssTheme(id, name) {
  if (!isValidUserCustomCssThemeId(id)) throw new Error('Invalid custom CSS theme ID');
  return validateThemeName(name);
}

export function syncCustomCssThemes(dataDir, before, after) {
  const oldThemes = new Map(before.themes.map(theme => [theme.id, theme]));
  const newThemes = new Map(after.themes.map(theme => [theme.id, theme]));
  for (const id of oldThemes.keys()) {
    if (!newThemes.has(id)) deleteCustomCssTheme(dataDir, id);
  }
  let renamed = false;
  for (const { id, name, css } of newThemes.values()) {
    const old = oldThemes.get(id);
    if (!old) createCustomCssTheme(dataDir, { id, name, css });
    else {
      if (old.css !== css) saveThemeCss(dataDir, id, css);
      if (old.name !== name) renamed = true;
    }
  }
  if (renamed) writeUserThemeEntries(dataDir, after.themes.map(({ id, name }) => ({ id, name })));
  if (before.custom !== after.custom) saveThemeCss(dataDir, DEFAULT_CSS_THEME_ID, after.custom);
}

export function deleteCustomCssTheme(dataDir, themeId) {
  if (isBuiltinCssThemeId(themeId)) {
    throw new Error('Built-in themes cannot be deleted');
  }
  if (!isValidUserCustomCssThemeId(themeId)) {
    throw new Error('Invalid custom CSS theme ID');
  }
  const dirState = inspectThemesDir(dataDir);
  if (dirState.status === 'symlink') {
    throw new Error('Custom CSS themes directory must not be a symbolic link');
  }
  if (dirState.status !== 'ok') {
    throw new Error('Custom CSS theme not found');
  }
  const indexPath = customCssThemesIndexPath(dataDir);
  if (lstatSync(indexPath, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('Custom CSS theme index must not be a symbolic link');
  }
  const existingEntries = readUserThemeEntries(dataDir);
  const idx = existingEntries.findIndex(entry => entry.id === themeId);
  if (idx === -1) {
    throw new Error('Custom CSS theme not found');
  }
  const cssPath = customCssThemePath(dataDir, themeId);
  const cssStat = lstatSync(cssPath, { throwIfNoEntry: false });
  if (cssStat?.isSymbolicLink()) {
    throw new Error('Custom CSS path must not be a symbolic link');
  }
  if (cssStat && !cssStat.isFile()) {
    throw new Error('Custom CSS path must be a regular file');
  }
  const nextEntries = existingEntries.filter(entry => entry.id !== themeId);
  writeUserThemeEntries(dataDir, nextEntries);
  if (cssStat?.isFile()) {
    const afterStat = lstatSync(cssPath, { throwIfNoEntry: false });
    if (afterStat && !afterStat.isSymbolicLink() && afterStat.isFile()) {
      unlinkSync(cssPath);
    }
  }
  return {
    ok: true,
    deletedId: themeId,
    themes: listCustomCssThemes(dataDir)
  };
}

export function customCssFileStamp(filePath) {
  try {
    const st = lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile()) return '';
    return `${st.dev}:${st.ino}:${st.mode}:${st.mtimeMs}:${st.ctimeMs}:${st.size}`;
  } catch {
    return '';
  }
}

export function themeCssFileStamp(dataDir, themeId = DEFAULT_CSS_THEME_ID) {
  const resolved = resolveCustomCssTheme(dataDir, themeId);
  if (resolved.id !== DEFAULT_CSS_THEME_ID && inspectThemesDir(dataDir).status !== 'ok') {
    return `${resolved.id}|`;
  }
  return `${resolved.id}|${customCssFileStamp(resolved.path)}`;
}
