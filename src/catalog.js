import { celebrate } from './celebration.js';
import { openManagement, closeManagement } from './management-ui.js';
import { inventoryMarkup } from './inventory-ui.js';
import { demoMarkup, bindDemoControls } from './demo-ui.js';
import { xcMusicMarkup, bindXCMusicControls } from './xcmusic-ui.js';
import { biliDeskMarkup, bindBiliDeskControls } from './bilidesk-ui.js';
import { features, featureCategory, featureCategoryName } from './features.js';
import { analyzeInput, getProvider, isSharePage, parseUrl } from './netdisk.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const desktop = window.alleyDesktop;
const authScreen = $('#authScreen');
const loginForm = $('#loginForm');
const registerForm = $('#registerForm');
const authFeedback = $('#authFeedback');
const credentialsOverlay = $('#credentialsOverlay');
const featureGrid = $('#featureGrid');
const sceneHomePage = $('#sceneHomePage');
const collectionPage = $('#collectionPage');
const detailPage = $('#detailPage');
const sitePage = $('#sitePage');
const profilePage = $('#profilePage');
const settingsPage = $('#settingsPage');
const netdiskToolPage = $('#netdiskToolPage');
const newTabPage = $('#newTabPage');
const siteBookmarkButton = $('#siteBookmarkButton');
const siteLinkSwiftButton = $('#siteLinkSwiftButton');
const siteFrameShell = $('#siteFrameShell');
const sitePlaceholder = $('#sitePlaceholder');
const catalogPagination = $('#catalogPagination');
const historyGrid = $('#historyGrid');
const siteWarningOverlay = $('#siteWarningOverlay');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const catalogPageSize = 6;
const homePageSize = 6;
const categoryData = [
  { id: 'all', label: '全部功能', tabLabel: '全部', icon: '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z"/>' },
  { id: 'steam', label: 'Steam 工具', tabLabel: 'Steam', icon: '<circle cx="12" cy="12" r="9"/><circle cx="16" cy="8" r="2.5"/><path d="m4.5 10 4.2 2.4m.9.5 3.8 2.2"/>' },
  { id: 'utility', label: '桌面工具', tabLabel: '桌面工具', icon: '<path d="M4 7h16v12H4zM8 7V4h8v3M12 11v4m-2-2h4"/>' },
  { id: 'website', label: '巷中站点', tabLabel: '巷中站点', icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>' },
  { id: 'builtin', label: '内置页面', tabLabel: '内置页面', icon: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>' },
];
const iconPaths = {
  steam: '<circle cx="8" cy="12" r="2.7"/><circle cx="17.7" cy="6.5" r="3.1"/><path d="m10.3 10.5 4.8-2.6M7.4 14.4l-3.5 1.9m4.5-1 3.1 1.8a3.1 3.1 0 1 0 1.7-5.7"/>',
  utility: '<path d="M3 6h18v12H3zM6 6V4h12v2m-8 4 2 2-2 2m4 0h4"/>',
  website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  builtin: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
};
const actionIcons = {
  view: '<path d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>',
  preview: '<path d="M4 6h16v13H4zM4 10h16m-11-4v4m6-4v4M8 14h3m2 0h3m-8 3h3"/>',
  open: '<path d="M12 16V4m0 0L7 9m5-5 5 5M5 14v5h14v-5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  back: '<path d="m14 18-6-6 6-6"/>',
};
const iconSvg = (feature) => `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[featureCategory(feature)] || iconPaths.utility}</svg>`;
const actionSvg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${actionIcons[name] || actionIcons.view}</svg>`;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const typeLabel = (feature) => featureCategoryName(feature);
const state = { username: null, displayName: '', installed: new Set(['street-postcard']), selected: 'street-postcard', profileUsername: null, profile: null, preferences: { muted: true, lightweight: false, theme: 'dark', favorites: [], history: [], navigationPolicy: 'allowlist', allowedHosts: [], blockedHosts: [], allowHttp: false, allowLocalNetwork: false, allowPopups: false, allowExternalProtocols: false, downloadsEnabled: true, downloadBaseUrl: 'https://vault.600318.xyz/', downloadDirectory: '', allowedPermissions: [], closeToTray: true, webBookmarks: [] }, ready: false };
let filter = 'all';
let collectionMode = 'favorites';
let routeStack = ['rainalley://app/home'];
let routeIndex = 0;
let pendingSiteUrl = '';
let siteCurrentUrl = '';
let activeBrowserTabId = 'home';
let activePinnedBrowserTabId = 'home';
let activeSiteTabId = '';
let browserTabs = [];
let browserTabSequence = 0;
const activeDownloads = new Map();
let authBusy = false;
let previewTimer = 0;
let previewFeatureId = null;
let pendingCredentials = null;
let credentialDataUrl = null;
let lastCredentialPath = null;
let commentRequest = 0;
let replyTarget = null;
let loadedComments = [];
let commentsBefore = null;
let mountedToolId = '';
const detailTemplate = [...detailPage.childNodes].map(node => node.cloneNode(true));
const toolSurfaces = new Map();

function selectToolTab(feature) {
  let tab = browserTabs.find(item => item.featureId === feature.id && item.kind === 'tool');
  if (!tab) { tab = createSiteTab(feature.name); tab.kind = 'tool'; tab.featureId = feature.id; }
  activeBrowserTabId = tab.id;
  activeSiteTabId = '';
  renderBrowserTabs();
  return tab;
}
function mountTool(feature) {
  if (mountedToolId === feature.id) return false;
  if (mountedToolId) {
    const fragment = document.createDocumentFragment();
    fragment.append(...detailPage.childNodes);
    toolSurfaces.set(mountedToolId, { fragment, replyTarget, loadedComments, commentsBefore, scroll: window.scrollY });
  } else detailPage.replaceChildren();
  const saved = toolSurfaces.get(feature.id);
  mountedToolId = feature.id;
  ++commentRequest;
  replyTarget = saved?.replyTarget || null; loadedComments = saved?.loadedComments || []; commentsBefore = saved?.commentsBefore || null;
  if (saved) detailPage.append(saved.fragment);
  else detailPage.append(...detailTemplate.map(node => node.cloneNode(true)));
  $('#detailBack')?.addEventListener('click', goCollection);
  return !saved;
}
let boundsRaf = 0;
let catalogPage = 0;
let catalogFilteredItems = [];
let catalogLoadObserver = null;
let catalogScrollArmed = false;
let selectedCs2Directory = '';
let toastTimer = 0;
let homeVisibleCount = homePageSize;
let homeHasScrolled = false;
let homeLoadObserver = null;
let settingsSaveTimer = 0;
let settingsRevision = 0;
const envelopeAnimationTimers = new WeakMap();
document.addEventListener('visibilitychange', () => { document.documentElement.dataset.effectsPaused = String(document.hidden); });
desktop?.onSuspend?.(() => { document.documentElement.dataset.effectsPaused = 'true'; document.dispatchEvent(new Event('alley:suspend-effects')); });
desktop?.onResume?.(() => { document.documentElement.dataset.effectsPaused = 'false'; scheduleSiteBounds(); });
desktop?.onSiteFullscreenExited?.(() => scheduleSiteBounds());

function celebrateMilestone(key) {
  void celebrate(key, state.preferences, desktop);
}

function toast(message, tone = 'info', duration = 2600) {
  const element = $('#toast');
  if (!element) return;
  element.textContent = String(message || '');
  element.classList.toggle('is-error', tone === 'error');
  element.classList.toggle('is-success', tone === 'success');
  element.classList.toggle('is-warning', tone === 'warning');
  element.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove('is-visible'), duration);
}

let lastRevealedBrowserTabId = '';
function renderBrowserTabs() {
  const list = $('#websiteTabs');
  if (!list) return;
  list.innerHTML = browserTabs.map((tab) => {
    const selected = activeBrowserTabId === tab.id;
    const full = String(tab.title || tab.hostname || '新标签页');
    const label = full;
    return `<div class="browser-tab${selected ? ' is-active' : ''}" role="presentation" draggable="true" data-sort-tab="${escapeHtml(tab.id)}"><button class="browser-tab-label" type="button" role="tab" data-browser-tab="${escapeHtml(tab.id)}" aria-controls="${tab.kind === 'settings' ? 'settingsPage' : tab.kind === 'tool' ? (tab.featureId === 'netdisk-links' ? 'netdiskToolPage' : 'detailPage') : 'sitePage'}" aria-selected="${selected}" aria-label="切换到 ${escapeHtml(full)}" title="${escapeHtml(full)}"><i class="browser-tab-mark" aria-hidden="true"></i><span>${escapeHtml(label)}</span></button><button class="browser-tab-close" type="button" data-close-browser-tab="${escapeHtml(tab.id)}" aria-label="关闭标签页：${escapeHtml(full)}" title="关闭标签页">×</button></div>`;
  }).join('');
  for (const id of ['home', 'collection', 'profile']) {
    const button = $(`[data-browser-tab="${id}"]`);
    const selected = activeBrowserTabId === id;
    if (!button) continue;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-selected', String(selected));
  }
  if (lastRevealedBrowserTabId !== activeBrowserTabId) {
    list.querySelector('.browser-tab.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    lastRevealedBrowserTabId = activeBrowserTabId;
  }
  $('#allTabsCount').textContent = String(browserTabs.length + 3);
  if ($('#allTabsDialog').open) renderAllTabs();
}

let allTabsOpening = false;
let allTabsBackground;
function renderAllTabs() {
  const list = $('#allTabsList');
  const scroll = list.scrollTop;
  const focused = document.activeElement.closest('[data-overview-tab], [data-overview-close]');
  const focusId = focused?.dataset.overviewTab || focused?.dataset.overviewClose;
  const wasClose = Boolean(focused?.dataset.overviewClose);
  const oldIndex = focused ? [...list.children].indexOf(focused.closest('.all-tabs-row')) : -1;
  const tabs = [{ id: 'home', title: '主页', kind: 'pinned' }, { id: 'collection', title: '收藏', kind: 'pinned' }, { id: 'profile', title: '个人', kind: 'pinned' }, ...browserTabs];
  $('#allTabsSummary').textContent = `${tabs.length} 个`;
  list.innerHTML = tabs.map(tab => {
    const title = escapeHtml(tab.title || tab.hostname || '新标签页');
    const selected = tab.id === activeBrowserTabId;
    const description = tab.kind === 'pinned' ? '固定入口' : tab.kind === 'settings' ? '应用设置' : tab.kind === 'tool' ? '内置工具' : tab.url || '等待输入网页地址';
    return `<div class="all-tabs-row${selected ? ' is-active' : ''}"><button class="all-tabs-select" type="button" data-overview-tab="${escapeHtml(tab.id)}"${selected ? ' aria-current="page"' : ''}><i class="browser-tab-mark" aria-hidden="true"></i><span class="all-tabs-copy"><strong>${title}</strong><small>${escapeHtml(description)}</small></span>${selected ? '<span class="all-tabs-current">当前</span>' : ''}</button>${tab.kind === 'pinned' ? '<span class="all-tabs-fixed">固定</span>' : `<button type="button" class="all-tabs-remove" data-overview-close="${escapeHtml(tab.id)}" aria-label="关闭标签页：${title}" title="关闭标签页">×</button>`}</div>`;
  }).join('');
  if (focusId) {
    const same = [...list.querySelectorAll(wasClose ? '[data-overview-close]' : '[data-overview-tab]')].find(button => (button.dataset.overviewClose || button.dataset.overviewTab) === focusId);
    (same || list.children[Math.min(oldIndex, list.children.length - 1)]?.querySelector('button') || $('#allTabsClose')).focus({ preventScroll: true });
  }
  list.scrollTop = scroll;
}
function closeAllTabs() {
  const dialog = $('#allTabsDialog');
  if (dialog.open) dialog.close();
  dialog.hidden = true;
  allTabsBackground?.remove(); allTabsBackground = null;
  $('#allTabsButton').setAttribute('aria-expanded', 'false');
  $('#allTabsButton').focus({ preventScroll: true });
  scheduleSiteBounds();
}
async function showAllTabs() {
  const dialog = $('#allTabsDialog');
  if (allTabsOpening || dialog.open) return;
  allTabsOpening = true;
  try {
    if (!sitePage.hidden && activeSiteTabId) {
      const tabId = activeSiteTabId;
      const capture = await desktop.captureWebsiteBackground(tabId).catch(() => null);
      if (sitePage.hidden || activeSiteTabId !== tabId) return;
      if (capture) {
        allTabsBackground = document.createElement('img');
        allTabsBackground.className = 'website-modal-background'; allTabsBackground.alt = '';
        allTabsBackground.src = capture.dataUrl;
        const b = capture.bounds;
        Object.assign(allTabsBackground.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.width}px`, height: `${b.height}px` });
        await allTabsBackground.decode().catch(() => {});
        document.body.append(allTabsBackground);
      }
      await desktop.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, tabId).catch(() => {});
    }
    renderAllTabs(); dialog.hidden = false; dialog.showModal();
    $('#allTabsButton').setAttribute('aria-expanded', 'true');
    const selected = $('#allTabsList [aria-current="page"]');
    (selected || $('#allTabsClose')).focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'nearest' });
    scheduleSiteBounds();
  } finally { allTabsOpening = false; }
}

function createSiteTab(title = '新标签页') {
  const id = `tab-${Date.now().toString(36)}-${(++browserTabSequence).toString(36)}`;
  const tab = { id, title, url: '', loading: false, loadError: '' };
  browserTabs.push(tab);
  activeSiteTabId = id;
  activeBrowserTabId = id;
  renderBrowserTabs();
  return tab;
}

async function ensureActiveWebsiteTab(title = '新标签页') {
  let tab = browserTabs.find((item) => item.id === activeBrowserTabId);
  if (!tab || tab.kind === 'tool' || tab.kind === 'settings') tab = createSiteTab(title);
  await desktop?.registerWebsiteTab(tab.id).catch(() => {});
  await desktop?.activateWebsiteTab(tab.id).catch(() => {});
  activeSiteTabId = tab.id;
  activeBrowserTabId = tab.id;
  return tab;
}

async function activateBrowserTab(id) {
  if (id === 'home') { showScene(); return; }
  if (id === 'collection') { showCollection(); return; }
  if (id === 'profile') { openProfile(); return; }
  const tab = browserTabs.find((item) => item.id === id);
  if (!tab) return;
  if (tab.kind === 'settings') { showSettings(); return; }
  if (tab.kind === 'tool') { await openFeature(tab.featureId); return; }
  activeBrowserTabId = tab.id;
  activeSiteTabId = tab.id;
  try {
    const page = await desktop.activateWebsiteTab(tab.id);
    if (page?.url) tab.url = page.url;
    if (page?.title) tab.title = page.title;
    tab.canGoBack = page?.canGoBack === true;
    tab.canGoForward = page?.canGoForward === true;
    if (typeof page?.loading === 'boolean') tab.loading = page.loading;
  } catch { /* the new-tab surface remains available when a view is not ready yet */ }
  renderBrowserTabs();
  if (tab.url) {
    siteCurrentUrl = tab.url;
    updateAddress(tab.url, false);
    updateSiteBookmarkButton();
    updateSiteLinkSwiftButton();
    showPage('site');
    updateSitePlaceholder(tab);
  } else {
    updateAddress('', false);
    showPage('new-tab');
    requestAnimationFrame(() => $('#appAddressInput')?.focus({ preventScroll: true }));
  }
  updateNavigationButtons();
  scheduleSiteBounds();
}

async function closeBrowserTab(id) {
  const index = browserTabs.findIndex((tab) => tab.id === id);
  if (index < 0) return;
  const [closed] = browserTabs.splice(index, 1);
  if (closed.kind === 'settings') {
    if (settingsSaveTimer) { clearTimeout(settingsSaveTimer); settingsSaveTimer = 0; ++settingsRevision; await saveSettings({ quiet: true }); }
    for (const input of settingsPage.querySelectorAll('input[type="password"]')) input.value = '';
  } else if (closed.kind === 'tool') { toolSurfaces.delete(closed.featureId); if (mountedToolId === closed.featureId) { mountedToolId = ''; detailPage.replaceChildren(...detailTemplate.map(node => node.cloneNode(true))); } }
  else await desktop.closeWebsite(id).catch(() => {});
  if (activeBrowserTabId !== id) { renderBrowserTabs(); return; }
  const next = browserTabs[Math.min(index, browserTabs.length - 1)];
  await activateBrowserTab(next?.id || activePinnedBrowserTabId);
}

async function createBlankBrowserTab() {
  const tab = createSiteTab('新标签页');
  await desktop?.registerWebsiteTab(tab.id).catch(() => {});
  activeSiteTabId = tab.id;
  await desktop.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, null).catch(() => {});
  updateAddress('', false);
  showPage('new-tab');
  $('#appAddressInput')?.focus({ preventScroll: true });
  return tab;
}

function setMaximizedButton(button, maximized) {
  if (!button) return;
  const state = Boolean(maximized);
  button.setAttribute('aria-label', state ? '还原窗口' : '最大化窗口');
  button.setAttribute('title', state ? '还原窗口' : '最大化窗口');
  button.setAttribute('aria-pressed', String(state));
}

function applyTheme(theme) {
  document.documentElement.dataset.lightweight = String(Boolean(state.preferences.lightweight));
  if (state.preferences.lightweight) document.dispatchEvent(new Event('alley:suspend-effects'));
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#ffffff' : '#000000');
  const light = next === 'light';
  return next;
}

async function toggleTheme() {
  const next = applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  state.preferences.theme = next;
  try { await desktop?.saveState({ theme: next }); } catch { /* theme stays available for this session */ }
}

function savePreferences(input) {
  state.preferences = { ...state.preferences, ...input };
  return desktop?.saveState(input);
}

function favoriteIds() { return Array.isArray(state.preferences.favorites) ? state.preferences.favorites : []; }
function historyIds() { return Array.isArray(state.preferences.history) ? state.preferences.history : []; }
function isFavorite(id) { return favoriteIds().includes(id); }
function historyWith(id) { return [id, ...historyIds().filter((value) => value !== id)].slice(0, 300); }
function webBookmarks() { return Array.isArray(state.preferences.webBookmarks) ? state.preferences.webBookmarks : []; }
function normalizeWebBookmarkUrl(value) {
  try { const url = new URL(String(value || '')); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || isPrivateHost(url.hostname)) return null; return url.toString(); } catch { return null; }
}
function findWebBookmark(value) { const normalized = normalizeWebBookmarkUrl(value); return normalized ? webBookmarks().find((item) => item.url === normalized) || null : null; }
function updateSiteBookmarkButton() {
  if (!siteBookmarkButton) return;
  const current = sitePage.hidden ? null : normalizeWebBookmarkUrl(siteCurrentUrl);
  const active = Boolean(current && findWebBookmark(current));
  siteBookmarkButton.disabled = !current;
  siteBookmarkButton.classList.toggle('is-bookmarked', active);
  siteBookmarkButton.setAttribute('aria-pressed', String(active));
  siteBookmarkButton.setAttribute('aria-label', active ? '取消收藏当前网页' : '收藏当前网页');
  siteBookmarkButton.title = active ? '取消收藏当前网页' : '收藏当前网页';
  const label = siteBookmarkButton.querySelector('span'); if (label) label.textContent = active ? '已收藏' : '收藏网页';
}
async function toggleWebBookmark(value = siteCurrentUrl, title = '') {
  const url = normalizeWebBookmarkUrl(value);
  if (!url) { toast('当前页面不是可收藏的 HTTP 或 HTTPS 网页。'); return; }
  const current = webBookmarks();
  const existing = current.find((item) => item.url === url);
  const pageTitle = browserTabs.find((tab) => tab.id === activeSiteTabId)?.title;
  const next = existing ? current.filter((item) => item.url !== url) : [{ url, hostname: new URL(url).hostname, title: String(title || pageTitle || new URL(url).hostname).trim().slice(0, 160) || new URL(url).hostname, createdAt: Date.now(), lastUsedAt: Date.now() }, ...current].slice(0, 300);
  try { await savePreferences({ webBookmarks: next }); } catch { toast('网页收藏保存失败，请检查本机磁盘空间。'); return; }
  updateSiteBookmarkButton();
  if (collectionMode === 'web') renderFeatures();
  toast(existing ? '已取消网页收藏。' : '网页已收进收藏。');
}

function updateNavigationButtons() {
  const siteTab = browserTabs.find((tab) => tab.id === activeSiteTabId);
  const showingWebsite = !sitePage.hidden && Boolean(siteTab);
  const showingBlankTab = !newTabPage.hidden;
  $('#addressBack').disabled = showingWebsite ? siteTab.canGoBack !== true : showingBlankTab || routeIndex <= 0;
  $('#addressForward').disabled = showingWebsite ? siteTab.canGoForward !== true : showingBlankTab || routeIndex >= routeStack.length - 1;
  $('#addressRefresh').disabled = showingBlankTab;
  $('#addressRefresh').setAttribute('aria-label', showingWebsite ? '刷新网页' : '重新打开当前页面');
  $('#addressRefresh').title = showingWebsite ? '刷新网页' : '重新打开当前页面';
}

function updateSitePlaceholder(tab) {
  if (!tab) return;
  if (tab.loading) {
    $('#sitePlaceholderTitle').textContent = '正在打开网页';
    $('#sitePlaceholderText').textContent = '页面正在载入，连接较慢时请稍候。';
    sitePlaceholder.hidden = false;
  } else if (tab.loadError) {
    $('#sitePlaceholderTitle').textContent = '网页加载失败';
    $('#sitePlaceholderText').textContent = tab.loadError;
    sitePlaceholder.hidden = false;
  } else {
    sitePlaceholder.hidden = true;
  }
}

function updateDownloadIndicator(details = null) {
  const button = $('#downloadFolderButton');
  const indicator = $('#downloadIndicator');
  const label = $('#downloadActivityLabel');
  if (!button || !indicator || !label) return;
  if (details?.id) {
    if (['started', 'progress', 'paused', 'interrupted'].includes(details.status)) activeDownloads.set(details.id, { ...activeDownloads.get(details.id), ...details });
    else activeDownloads.delete(details.id);
    if (details.status === 'started') toast(`正在下载：${details.name || '文件'}`, 'info', 5000);
    else if (details.status === 'completed') toast(`下载完成：${details.name || '文件'}`, 'success', 4200);
    else if (details.status === 'failed') toast(`下载失败：${details.name || '文件'}`, 'error', 4200);
    else if (details.status === 'interrupted') toast(`下载中断：${details.name || '文件'}`, 'warning', 4200);
    else if (details.status === 'progress' && details.total > 0) {
      const percent = Math.max(0, Math.min(100, Math.floor(details.received / details.total * 100)));
      const active = activeDownloads.get(details.id);
      if (percent >= (active?.lastAnnouncedPercent || 10) + 10) {
        active.lastAnnouncedPercent = percent;
        activeDownloads.set(details.id, active);
        toast(`正在下载 ${percent}%：${details.name || '文件'}`, 'info', 3200);
      }
    }
  }
  const count = activeDownloads.size;
  indicator.hidden = count === 0;
  button.classList.toggle('is-downloading', count > 0);
  button.title = count ? `查看下载（${count} 个未完成）` : '查看下载';
  button.setAttribute('aria-label', button.title);
  label.textContent = count ? `${count} 个未完成` : '';
}

const downloadStatusLabels = {
  completed: '已完成',
  failed: '下载失败',
  cancelled: '已取消',
  paused: '已暂停',
  interrupted: '连接中断',
};

function formatDownloadSize(bytes) {
  if (bytes >= 2 ** 30) return `${(bytes / 2 ** 30).toFixed(1)} GB`;
  if (bytes >= 2 ** 20) return `${(bytes / 2 ** 20).toFixed(1)} MB`;
  if (bytes >= 2 ** 10) return `${(bytes / 2 ** 10).toFixed(1)} KB`;
  return `${bytes} B`;
}

function renderDownloads(items) {
  const list = $('#downloadsList');
  if (!list) return;
  const focusedButton = list.contains(document.activeElement) ? document.activeElement : null;
  const focusedRowId = focusedButton?.closest('[data-download-row]')?.dataset.downloadRow;
  const merged = new Map(items.map((item) => [item.id, item]));
  for (const [id, item] of activeDownloads) {
    if (!merged.has(id)) merged.set(id, item);
  }
  const rows = [...merged.values()];
  list.innerHTML = rows.length ? rows.map((item) => {
    const id = escapeHtml(item.id);
    const name = escapeHtml(item.name);
    const downloading = ['started', 'progress'].includes(item.status);
    const unfinished = downloading || ['paused', 'interrupted'].includes(item.status);
    const totalKnown = item.total > 0;
    const percent = totalKnown ? Math.max(0, Math.min(100, Math.floor(item.received / item.total * 100))) : 0;
    const status = downloadStatusLabels[item.status] || '正在下载';
    const size = formatDownloadSize(item.received);
    const progressText = unfinished && totalKnown ? ` · ${size} / ${formatDownloadSize(item.total)}（${percent}%）` : ` · ${size}`;
    const control = (action, label) => `<button type="button" data-download-action="${action}" data-download-id="${id}" aria-label="${label}：${name}">${label}</button>`;
    let controls = '';
    if (unfinished) {
      if (downloading) controls = control('pause', '暂停');
      else if (item.status === 'paused' || item.canResume !== false) controls = control('resume', '继续下载');
      controls += control('cancel', '取消下载');
    } else if (item.status === 'completed') {
      controls = `<button type="button" data-download-open="${id}" aria-label="打开文件：${name}">打开文件</button>`;
    }
    const progress = unfinished && (totalKnown || downloading)
      ? `<progress max="100"${totalKnown ? ` value="${percent}"` : ''} aria-label="${name}的下载进度"></progress>`
      : '';
    return `<article class="download-row" data-download-row="${id}"><div class="download-row-copy"><strong title="${name}">${name}</strong><span>${status}${progressText}${item.status === 'interrupted' && item.canResume === false ? ' · 请从原网页重新下载' : ''}</span></div>${progress}<div class="download-row-actions">${controls}</div></article>`;
  }).join('') : '<p class="downloads-empty">暂时没有下载记录。网页开始下载文件后，进度会显示在这里。</p>';
  if (focusedRowId) {
    const row = list.querySelector(`[data-download-row="${CSS.escape(focusedRowId)}"]`);
    const actions = [...(row?.querySelectorAll('button') || [])];
    const previousAction = actions.find(button => button.dataset.downloadAction === focusedButton.dataset.downloadAction);
    (previousAction || actions[0] || $('#downloadsClose'))?.focus({ preventScroll: true });
  }
}

let downloadsOpening = false;
let downloadsBackground;
let downloadsPreviousFocus;
function closeDownloadsDialog() {
  $('#downloadsOverlay').hidden = true;
  downloadsBackground?.remove(); downloadsBackground = null;
  downloadsPreviousFocus?.focus({ preventScroll: true });
  scheduleSiteBounds();
}
async function showDownloads() {
  if (downloadsOpening || !$('#downloadsOverlay').hidden) return;
  downloadsOpening = true;
  downloadsPreviousFocus = document.activeElement;
  try {
  if (!sitePage.hidden) {
    const tabId = activeSiteTabId;
    const capture = await desktop.captureWebsiteBackground(tabId).catch(() => null);
    if (sitePage.hidden || tabId !== activeSiteTabId) return;
    if (capture) {
      downloadsBackground = document.createElement('img');
      downloadsBackground.className = 'website-modal-background'; downloadsBackground.alt = '';
      downloadsBackground.src = capture.dataUrl;
      const b = capture.bounds;
      Object.assign(downloadsBackground.style, { left: b.x + 'px', top: b.y + 'px', width: b.width + 'px', height: b.height + 'px' });
      await downloadsBackground.decode().catch(() => {});
      document.body.append(downloadsBackground);
    }
    await desktop.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, tabId).catch(() => {});
  }
  $('#downloadsOverlay').hidden = false;
  $('#downloadsClose').focus({ preventScroll: true });
  $('#downloadsList').innerHTML = '<p class="downloads-empty" role="status">正在读取下载记录…</p>';
  try {
    renderDownloads(await desktop.listDownloads());
  } catch {
    $('#downloadsList').innerHTML = '<p class="downloads-empty" role="status">暂时无法读取下载记录，请关闭后重试。</p>';
  }
  } finally { downloadsOpening = false; }
}

async function openWebBookmark(value) {
  const item = webBookmarks().find((entry) => entry.url === value);
  if (!item) return;
  item.lastUsedAt = Date.now();
  await savePreferences({ webBookmarks: webBookmarks() });
  await navigateAddress(item.url, true);
}
function animateHomeEnvelope(id) {
  const card = $(`#sceneFeatureRail [data-envelope-id="${CSS.escape(id)}"]`);
  if (!card) return Promise.resolve();
  const previousAnimation = envelopeAnimationTimers.get(card);
  if (previousAnimation) previousAnimation.resolve();
  card.classList.remove('is-opening');
  if (reduceMotion.matches || state.preferences.lightweight || document.visibilityState === 'hidden') return Promise.resolve();
  void card.offsetWidth;
  card.classList.add('is-opening');
  // Navigation waits for the card animation so the letter remains visible throughout the reveal.
  return new Promise((resolve) => {
    let timer;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      card.removeEventListener('animationend', handleAnimationEnd);
      card.classList.remove('is-opening');
      envelopeAnimationTimers.delete(card);
      resolve();
    };
    const handleAnimationEnd = (event) => {
      if (event.target === card && event.animationName === 'envelope-open-card') finish();
    };
    card.addEventListener('animationend', handleAnimationEnd);
    timer = window.setTimeout(finish, 1400);
    envelopeAnimationTimers.set(card, { resolve: finish });
  });
}
let openingEnvelopeId = null;
async function openEnvelopeFeature(id) {
  if (openingEnvelopeId) return;
  openingEnvelopeId = id;
  await animateHomeEnvelope(id);
  openingEnvelopeId = null;
  await openFeature(id);
}
async function toggleFavorite(id, { animateHome = false } = {}) {
  const previousFavorites = favoriteIds();
  const previousHistory = historyIds();
  const next = isFavorite(id) ? favoriteIds().filter((value) => value !== id) : [id, ...favoriteIds()].slice(0, 200);
  try { await savePreferences({ favorites: next, history: historyWith(id) }); }
  catch {
    state.preferences.favorites = previousFavorites;
    state.preferences.history = previousHistory;
    renderFeatures(); renderHeroHighlights();
    if (animateHome) requestAnimationFrame(() => { void animateHomeEnvelope(id); });
    toast('收藏没有保存成功，请检查本机磁盘空间。', 'error');
    return;
  }
  renderFeatures(); renderHeroHighlights();
  if (animateHome) requestAnimationFrame(() => { void animateHomeEnvelope(id); });
  toast(next.includes(id) ? '已收进我的收藏。' : '已从收藏中移除。');
}

function collectionAddress() {
  if (collectionMode === 'history') return 'rainalley://app/history';
  if (collectionMode === 'all') return `rainalley://app/catalog${filter === 'all' ? '' : `?category=${encodeURIComponent(filter)}`}`;
  if (collectionMode === 'web') return 'rainalley://app/web-bookmarks';
  return 'rainalley://app/favorites';
}

function setFilter(next) {
  filter = next;
  collectionMode = 'all';
  catalogPage = 0;
  for (const button of $$('[data-filter]')) {
    const selected = button.dataset.filter === next;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  renderFeatures();
  if (document.body.dataset.page === 'collection') updateAddress(collectionAddress(), !replayingRoute);
}

function featureStatusLabel(feature) {
  if (feature.availability !== 'ready') return '尚未上架';
  if (feature.kind === 'website') return '应用内打开';
  if (feature.kind === 'desktop-app' || feature.kind === 'desktop-plugin') {
    return state.installed.has(feature.id) ? '已安装' : '可安装';
  }
  return '直接使用';
}

function featureCard(feature) {
  const stateText = featureStatusLabel(feature);
  const installed = stateText === '已安装';
  const available = feature.availability === 'ready';
  const categoryClass = installed ? 'is-installed' : available ? 'is-available' : 'is-coming';
  const action = !available ? '查看详情' : feature.kind === 'website' ? '打开网站' : '打开工具';
  return `<article class="feature-card${installed ? ' is-installed' : ''}${state.selected === feature.id ? ' is-selected' : ''}" data-category="${escapeHtml(featureCategory(feature))}" data-envelope-id="${escapeHtml(feature.id)}" data-feature-card="${escapeHtml(feature.id)}" tabindex="0" aria-label="${action}：${escapeHtml(feature.name)}，${stateText}">
    <span class="envelope-paper" aria-hidden="true"><i class="envelope-flap"></i><i class="envelope-fold envelope-fold-left"></i><i class="envelope-fold envelope-fold-right"></i><i class="envelope-seal">${isFavorite(feature.id) ? '★' : '·'}</i></span>
    <button class="feature-open" type="button" data-feature-id="${escapeHtml(feature.id)}" aria-label="${action}：${escapeHtml(feature.name)}，${stateText}"><span class="feature-icon icon-${escapeHtml(featureCategory(feature))}">${iconSvg(feature)}</span><span class="feature-copy"><strong title="${escapeHtml(feature.name)}">${escapeHtml(feature.name)}</strong><small title="${escapeHtml(feature.summary)}">${escapeHtml(feature.summary)}</small></span><svg class="feature-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg><span class="feature-state ${categoryClass}"><i></i>${stateText}<small>${escapeHtml(typeLabel(feature))}</small></span></button>
    <button class="favorite-toggle${isFavorite(feature.id) ? ' is-favorite' : ''}" type="button" data-favorite-id="${escapeHtml(feature.id)}" aria-label="${isFavorite(feature.id) ? '取消收藏' : '收藏'} ${escapeHtml(feature.name)}" title="${isFavorite(feature.id) ? '取消收藏' : '收藏'}">${isFavorite(feature.id) ? '★' : '☆'}</button>
  </article>`;
}

function renderWebBookmark(item, index) {
  const title = item.title || item.hostname;
  let host = item.hostname;
  try { host = new URL(item.url).hostname; } catch { /* saved data is rendered as plain text */ }
  const indexLabel = String(index + 1).padStart(2, '0');
  return `<article class="feature-card web-bookmark-envelope" data-category="website" data-envelope-id="web-${index}" data-bookmark-index="${index}" data-bookmark-card="${escapeHtml(item.url)}" tabindex="0" aria-label="打开网页收藏：${escapeHtml(title)}">
    <span class="envelope-paper" aria-hidden="true"><i class="envelope-flap"></i><i class="envelope-fold envelope-fold-left"></i><i class="envelope-fold envelope-fold-right"></i><i class="envelope-seal">${indexLabel}</i></span>
    <button class="feature-open web-bookmark-open" type="button" data-bookmark-open="${escapeHtml(item.url)}" aria-label="打开网页：${escapeHtml(title)}"><span class="feature-icon icon-website"><svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths.website}</svg></span><span class="feature-copy"><strong title="${escapeHtml(title)}">${escapeHtml(title)}</strong><small title="${escapeHtml(item.url)}">${escapeHtml(item.url)}</small></span><svg class="feature-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg><span class="feature-state is-available"><i></i>网页收藏<small>${escapeHtml(host)}</small></span></button>
    <button class="favorite-toggle" type="button" data-bookmark-delete="${escapeHtml(item.url)}" aria-label="删除网页收藏：${escapeHtml(title)}" title="删除收藏">×</button>
  </article>`;
}

function observeCatalogLoad() {
  catalogLoadObserver?.disconnect();
  catalogLoadObserver = null;
  const sentinel = $('#catalogLoadSentinel');
  if (!sentinel || !('IntersectionObserver' in window)) return;
  catalogLoadObserver = new IntersectionObserver((entries) => {
    if (catalogScrollArmed && entries.some((entry) => entry.isIntersecting)) appendCatalogBatch();
  }, { root: featureGrid, rootMargin: '0px' });
  catalogLoadObserver.observe(sentinel);
}

function appendCatalogBatch() {
  const start = catalogPage * catalogPageSize;
  const batch = catalogFilteredItems.slice(start, start + catalogPageSize);
  if (!batch.length) return;
  const fragment = document.createDocumentFragment();
  for (const item of batch) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = collectionMode === 'web' ? renderWebBookmark(item, start) : featureCard(item);
    fragment.append(wrapper.firstElementChild);
  }
  $('#catalogLoadSentinel')?.remove();
  featureGrid.append(fragment);
  catalogPage += 1;
  if (start + batch.length < catalogFilteredItems.length) {
    const sentinel = document.createElement('div');
    sentinel.id = 'catalogLoadSentinel'; sentinel.className = 'catalog-load-sentinel';
    sentinel.setAttribute('role', 'status'); sentinel.textContent = '继续向下，展开更多信件';
    featureGrid.append(sentinel);
    observeCatalogLoad();
  } else catalogLoadObserver?.disconnect();
  if (catalogPagination) {
    catalogPagination.hidden = start + batch.length >= catalogFilteredItems.length;
    catalogPagination.innerHTML = catalogPagination.hidden ? '' : '<button type="button" data-catalog-page="1">继续显示</button>';
  }
}

function renderFeatures() {
  if (!featureGrid) return;
  catalogLoadObserver?.disconnect();
  catalogLoadObserver = null;
  catalogScrollArmed = false;
  catalogPage = 0;
  if (collectionMode === 'web') {
    catalogFilteredItems = webBookmarks();
    featureGrid.innerHTML = catalogFilteredItems.length ? '' : '<div class="empty-results"><strong>还没有网页收藏</strong><small>打开一个网站后，点工具栏的“收藏网页”，就能留在这里下次继续浏览。</small></div>';
    if (catalogFilteredItems.length) appendCatalogBatch();
    renderHistoryPreview();
    for (const [id, active] of [['favoritesModeButton', false], ['historyModeButton', false], ['allFeaturesModeButton', false], ['webBookmarksModeButton', true]]) { const button = $(`#${id}`); button?.classList.toggle('is-active', active); button?.setAttribute('aria-pressed', String(active)); }
    $('.catalog-tabs').hidden = true;
    return;
  }
  const sourceIds = collectionMode === 'history' ? historyIds() : favoriteIds();
  const source = collectionMode === 'history'
    ? sourceIds.map((id) => features.find((feature) => feature.id === id)).filter(Boolean)
    : collectionMode === 'all' ? features : features.filter((feature) => sourceIds.includes(feature.id));
  const filtered = source.filter((feature) => {
    const categoryMatch = filter === 'all' || featureCategory(feature) === filter;
    return categoryMatch;
  });
  catalogFilteredItems = filtered;
  featureGrid.innerHTML = filtered.length
    ? ''
    : collectionMode === 'favorites'
      ? '<div class="empty-results"><strong>还没有收藏的功能信</strong><small>回到主页，点开信封右上角的星标，把常用功能收进来。</small></div>'
      : '<div class="empty-results"><strong>还没有浏览历史</strong><small>你打开、阅读或收藏过的功能信，会在这里去重显示。</small></div>';
  if (filtered.length) appendCatalogBatch();
  renderHistoryPreview();
  for (const [id, active] of [['favoritesModeButton', collectionMode === 'favorites'], ['historyModeButton', collectionMode === 'history'], ['allFeaturesModeButton', collectionMode === 'all'], ['webBookmarksModeButton', false]]) {
    const button = $(`#${id}`); button?.classList.toggle('is-active', active); button?.setAttribute('aria-pressed', String(active));
  }
  $('.catalog-tabs').hidden = collectionMode !== 'all';
}

function renderHistoryPreview() {
  if (!historyGrid) return;
  if (collectionMode !== 'favorites') { $('#historyPreview').hidden = true; return; }
  const history = historyIds().map((id) => features.find((feature) => feature.id === id)).filter(Boolean).slice(0, 8);
  $('#historyPreview').hidden = false;
  historyGrid.innerHTML = history.length ? history.map(featureCard).join('') : '<div class="history-empty">打开过的功能会在这里留下去重记录。</div>';
}

function updateFeatureCounts() {
  const counts = { all: features.length, steam: 0, utility: 0, website: 0, builtin: 0 };
  for (const feature of features) counts[featureCategory(feature)] += 1;
  const featureCount = $('#featureCount');
  if (featureCount) featureCount.textContent = String(features.length).padStart(2, '0');
  const tabs = $('.catalog-tabs');
  if (tabs) {
    tabs.innerHTML = categoryData.map(({ id, tabLabel }) => {
      const selected = filter === id;
      return `<button class="catalog-tab${selected ? ' is-active' : ''}" type="button" data-filter="${id}" aria-pressed="${selected}">${tabLabel} <span class="tab-count">${String(counts[id]).padStart(2, '0')}</span></button>`;
    }).join('');
  }
}

function renderHeroHighlights() {
  const rail = $('#sceneFeatureRail');
  if (!rail) return;
  const search = $('#homeToolSearch');
  const query = search.value.normalize('NFKC').toLowerCase().trim();
  const terms = query.split(/\s+/);
  const visible = query ? features.filter((feature) => {
    const text = `${feature.name} ${feature.summary} ${typeLabel(feature)}`.normalize('NFKC').toLowerCase();
    return terms.every((term) => text.includes(term));
  }) : features.slice(0, homeVisibleCount);
  $('#clearHomeToolSearch').hidden = !search.value;
  $('#heroFeatureCount').textContent = `${visible.length} / ${features.length}`;
  rail.innerHTML = visible.map((feature, index) => {
    const ready = feature.availability === 'ready';
    const status = featureStatusLabel(feature);
    const action = !ready ? '查看详情' : feature.kind === 'website' ? '打开网站' : '打开工具';
    return `<article class="home-envelope${state.selected === feature.id ? ' is-selected' : ''}" data-category="${escapeHtml(featureCategory(feature))}" data-envelope-id="${escapeHtml(feature.id)}">
    <button class="home-envelope-open" type="button" data-feature-id="${escapeHtml(feature.id)}" aria-label="${action}：${escapeHtml(feature.name)}，${status}">
      <span class="home-envelope-index">${String(index + 1).padStart(2, '0')}</span>
      <span class="home-envelope-art" aria-hidden="true"><i class="envelope-back"></i><i class="envelope-letter"><b></b><b></b><b></b></i><i class="envelope-fold envelope-fold-left"></i><i class="envelope-fold envelope-fold-right"></i><i class="envelope-pocket"></i><i class="envelope-flap"></i><i class="envelope-seal">${isFavorite(feature.id) ? '★' : '·'}</i></span>
      <span class="home-envelope-copy"><strong title="${escapeHtml(feature.name)}">${escapeHtml(feature.name)}</strong><small title="${escapeHtml(feature.summary)}">${escapeHtml(feature.summary)}</small></span>
      <span class="hero-feature-status ${ready ? 'is-available' : 'is-coming'}"><i aria-hidden="true"></i>${status}</span>
      <span class="home-envelope-read">${action} <span aria-hidden="true">›</span></span>
    </button>
    <button class="home-envelope-favorite${isFavorite(feature.id) ? ' is-favorite' : ''}" type="button" data-favorite-id="${escapeHtml(feature.id)}" aria-pressed="${isFavorite(feature.id)}" aria-label="${isFavorite(feature.id) ? '取消收藏' : '收藏'} ${escapeHtml(feature.name)}" title="${isFavorite(feature.id) ? '取消收藏' : '收藏'}">${isFavorite(feature.id) ? '★' : '☆'}</button>
  </article>`;
  }).join('');
  const hasMore = !query && visible.length < features.length;
  const loadButton = $('#homeLoadMore');
  if (loadButton) {
    loadButton.hidden = !hasMore;
    loadButton.textContent = `显示更多工具（剩余 ${features.length - visible.length} 个）`;
  }
  const loadStatus = $('#homeLoadStatus');
  if (query) loadStatus.textContent = visible.length ? `找到 ${visible.length} 个工具。` : '没找到相关工具，试试换个关键词。';
  else loadStatus.textContent = hasMore ? `已显示 ${visible.length} 个工具。` : `已显示全部 ${features.length} 个工具。`;
}

function loadMoreHomeFeatures() {
  if ($('#homeToolSearch').value.trim() || homeVisibleCount >= features.length) return;
  homeVisibleCount = Math.min(features.length, homeVisibleCount + homePageSize);
  renderHeroHighlights();
}

function updateInstallationSummary() {
  const count = features.filter((feature) => state.installed.has(feature.id)).length;
  const activeCount = $('#activeCount');
  const readyCount = $('#readyCount');
  if (activeCount) activeCount.textContent = String(count).padStart(2, '0');
  if (readyCount) readyCount.textContent = String(features.filter((feature) => feature.availability === 'ready').length).padStart(2, '0');
}

function showPage(page) {
  closeManagement();
  // A fullscreen native view can occlude the renderer and pause its RAF.
  // Hide it immediately when leaving the site, before scheduling layout.
  if (page !== 'site') desktop?.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }).catch(() => {});
  sceneHomePage.hidden = page !== 'scene';
  collectionPage.hidden = page !== 'collection';
  detailPage.hidden = page !== 'detail';
  sitePage.hidden = page !== 'site';
  profilePage.hidden = page !== 'profile';
  settingsPage.hidden = page !== 'settings';
  netdiskToolPage.hidden = page !== 'netdisk';
  newTabPage.hidden = page !== 'new-tab';
  const isScene = page === 'scene';
  const isCollection = page === 'collection';
  if (page === 'scene') activePinnedBrowserTabId = activeBrowserTabId = 'home';
  else if (page === 'collection') activePinnedBrowserTabId = activeBrowserTabId = 'collection';
  else if (page === 'profile') activePinnedBrowserTabId = activeBrowserTabId = 'profile';
  else if (!['site', 'new-tab', 'detail', 'netdisk', 'settings'].includes(page)) activeBrowserTabId = activePinnedBrowserTabId;
  document.body.dataset.page = page;
  document.documentElement.dataset.page = page;
  const appShell = $('#appShell');
  appShell?.classList.toggle('is-scene', isScene);
  appShell?.classList.toggle('is-collection', isCollection);
  appShell?.classList.toggle('is-subpage', !['scene', 'collection'].includes(page));
  for (const button of $$('[data-page]')) {
    const selected = button.dataset.page === page || (button.dataset.page === 'collection' && page === 'detail');
    button.classList.toggle('is-active', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  const route = page === 'scene' ? 'rainalley://app/home'
    : page === 'collection' ? collectionAddress()
      : page === 'management' ? 'rainalley://app/management'
      : page === 'settings' ? 'rainalley://app/settings'
        : page === 'profile' ? `rainalley://app/profile/${encodeURIComponent(state.profileUsername || state.username || '')}`
          : page === 'detail' ? `rainalley://app/feature/${encodeURIComponent(state.selected || '')}`
            : page === 'site' ? siteCurrentUrl
          : page === 'netdisk' ? 'rainalley://app/netdisk' : '';
  if (route) updateAddress(route, page !== 'site' && !replayingRoute);
  updateSiteBookmarkButton();
  updateSiteLinkSwiftButton();
  renderBrowserTabs();
  updateNavigationButtons();
  scheduleSiteBounds();
}

let replayingRoute = false;
function updateAddress(address, record = true) {
  const input = $('#appAddressInput');
  if (input) input.value = address || '';
  if (!address) {
    $('#addressSecure').title = '新标签页';
    $('#addressSecure').classList.remove('is-insecure');
    updateNavigationButtons();
    return;
  }
  $('#addressSecure').title = address.startsWith('https:') || address.startsWith('rainalley:') ? '安全连接' : 'HTTP 明文连接';
  $('#addressSecure').classList.toggle('is-insecure', address.startsWith('http:'));
  if (record && routeStack[routeIndex] !== address) {
    routeStack = routeStack.slice(0, routeIndex + 1);
    routeStack.push(address);
    routeIndex = routeStack.length - 1;
  }
  updateNavigationButtons();
}

async function navigateAddress(rawAddress, approved = false, fromHistory = false) {
  let address = String(rawAddress || '').trim();
  if (!address) return;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(address)) address = `https://${address}`;
  if (address.startsWith('rainalley://app/')) {
    let url; try { url = new URL(address); } catch { toast('应用内地址格式有误。'); return; }
    let segments; try { segments = url.pathname.split('/').filter(Boolean).map((part) => decodeURIComponent(part)); } catch { toast('雨巷页面地址格式有误。'); return; }
    replayingRoute = fromHistory;
    if (segments[0] === 'home' || segments.length === 0) showScene();
    else if (segments[0] === 'favorites') { setCollectionMode('favorites'); showCollection({ focus: false }); }
    else if (segments[0] === 'history') { setCollectionMode('history'); showCollection({ focus: false }); }
    else if (segments[0] === 'web-bookmarks') { setCollectionMode('web'); showCollection({ focus: false }); }
    else if (segments[0] === 'netdisk') showNetdiskTool();
    else if (segments[0] === 'catalog') {
      const category = url.searchParams.get('category');
      filter = categoryData.some((item) => item.id === category) ? category : 'all';
      setCollectionMode('all'); showCollection({ focus: false }); setFilter(filter);
    }
    else if (segments[0] === 'settings') showSettings();
    else if (segments[0] === 'management') { showPage('management'); openManagement(desktop, cs2InstallChoice, () => showPage('scene')); }
    else if (segments[0] === 'profile' && segments[1]) openProfile(segments[1]);
    else if (segments[0] === 'feature' && segments[1] && features.some((feature) => feature.id === segments[1])) openFeature(segments[1]);
    else toast('这个雨巷页面地址不存在。');
    replayingRoute = false;
    return;
  }
  let url;
  try { url = new URL(address); } catch { toast('请输入完整网址，例如 https://example.com/'); return; }
  if (!['https:', 'http:'].includes(url.protocol)) { showSiteWarning(url.toString()); return; }
  if (url.username || url.password) { toast('网页地址不能包含账号密码。'); return; }
  const settings = state.preferences;
  if (isPrivateHost(url.hostname) && !settings.allowLocalNetwork) { showLocalNetworkWarning(url.toString()); return; }
  const blocked = settings.blockedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  const knownHost = settings.allowedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  const policyAllows = settings.navigationPolicy === 'allow-all' || settings.navigationPolicy === 'blocklist' || (settings.navigationPolicy === 'allowlist' && knownHost);
  if (settings.navigationPolicy === 'deny-all' || blocked) { toast('这个站点被当前拦截规则禁止。可在设置里修改站点权限。'); return; }
  if (url.protocol === 'http:' && !settings.allowHttp) { showHttpWarning(url.toString()); return; }
  if (!policyAllows && !approved) { showSiteWarning(url.toString()); return; }
  if (approved && settings.navigationPolicy === 'allowlist' && !knownHost) {
    settings.allowedHosts = [...new Set([...settings.allowedHosts, url.hostname])];
    await savePreferences({ allowedHosts: settings.allowedHosts });
  }
  const appFeature = features.find((feature) => feature.siteUrl && new URL(feature.siteUrl).hostname === url.hostname);
  // The editable URL lives in the top address bar. Keep the page heading
  // descriptive instead of repeating the same host name underneath it.
  await openSiteUrl(url.toString(), appFeature?.name || url.hostname, approved || !policyAllows);
}

function showSiteWarning(url) {
  const target = new URL(url);
  if (!['https:', 'http:'].includes(target.protocol)) { showProtocolWarning(url); return; }
  if (isPrivateHost(target.hostname) && !state.preferences.allowLocalNetwork) { toast('本机和局域网地址默认禁止访问。可在设置里明确开启。'); return; }
  desktop?.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, activeSiteTabId || null).catch(() => {});
  siteWarningOverlay.dataset.kind = 'site';
  pendingSiteUrl = url;
  $('#siteWarningTitle').textContent = '即将打开外部网页';
  $('#siteWarningText').textContent = '请确认你信任这个地址。页面会在独立的应用内网页中打开，不会把雨巷账号令牌交给网站。';
  $('#siteWarningOpen').textContent = '确认打开';
  $('#siteWarningUrl').textContent = url;
  siteWarningOverlay.hidden = false;
  $('#siteWarningOpen').focus({ preventScroll: true });
}

function showDataClearConfirmation(kind) {
  siteWarningOverlay.dataset.kind = kind;
  pendingSiteUrl = '';
  $('#siteWarningTitle').textContent = kind === 'clear-browser-data' ? '清除网页浏览数据' : '清除雨巷来信应用数据';
  $('#siteWarningText').textContent = kind === 'clear-browser-data'
    ? '将清除应用内网站的 Cookie、缓存和本地存储。你会从这些网站退出登录；已下载文件和雨巷账号不会受影响。'
    : '将退出雨巷账号，并删除应用设置、收藏、浏览历史、网页收藏和站点数据。已下载文件和独立保存的主理人恢复凭据会保留。此操作无法撤销。';
  $('#siteWarningUrl').textContent = '';
  $('#siteWarningOpen').textContent = kind === 'clear-browser-data' ? '清除网页数据' : '清除全部应用数据';
  siteWarningOverlay.hidden = false;
}

let pendingHttpUrl = '';
function isPrivateHost(host) {
  const normalized = String(host).toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  const octets = /^\d+\.\d+\.\d+\.\d+$/.test(normalized) ? normalized.split('.').map(Number) : [];
  if (['localhost', 'home.arpa'].includes(normalized) || ['.localhost', '.local', '.internal', '.lan'].some((suffix) => normalized.endsWith(suffix))) return true;
  if (octets.length === 4) return octets[0] === 0 || octets[0] === 10 || octets[0] === 127 || (octets[0] === 169 && octets[1] === 254) || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168);
  if (!normalized.includes(':')) return false;
  const parts = normalized.split('::');
  if (parts.length > 2) return false;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const words = parts.length === 1 ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
  const nums = words.map((part) => Number.parseInt(part, 16));
  if (nums.length !== 8 || nums.some((value) => !Number.isFinite(value))) return false;
  const mapped = nums.slice(0, 5).every((value) => value === 0) && nums[5] === 0xffff;
  const compatible = nums.slice(0, 6).every((value) => value === 0);
  const nat64 = nums[0] === 0x64 && nums[1] === 0xff9b && nums.slice(2, 6).every((value) => value === 0);
  if (mapped || compatible || nat64) {
    const ipv4 = `${nums[6] >> 8}.${nums[6] & 255}.${nums[7] >> 8}.${nums[7] & 255}`;
    const octets = ipv4.split('.').map(Number);
    if (octets[0] === 0 || octets[0] === 10 || octets[0] === 127 || (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127) || (octets[0] === 169 && octets[1] === 254) || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168)) return true;
  }
  return nums.every((value) => value === 0) || (nums.slice(0, 7).every((value) => value === 0) && nums[7] === 1) || (nums[0] & 0xfe00) === 0xfc00 || (nums[0] & 0xffc0) === 0xfe80 || (nums[0] & 0xff00) === 0xff00 || nums[0] === 0x2002;
}
function showHttpWarning(url) {
  pendingHttpUrl = url;
  siteWarningOverlay.dataset.kind = 'http';
  $('#siteWarningTitle').textContent = '此网页使用未加密的 HTTP';
  $('#siteWarningText').textContent = 'HTTP 站点不会加密传输内容。只有你确认后，才会为当前地址启用 HTTP，并把域名加入许可列表。';
  $('#siteWarningUrl').textContent = url;
  $('#siteWarningOpen').textContent = '启用并打开';
  siteWarningOverlay.hidden = false;
  $('#siteWarningOpen').focus({ preventScroll: true });
}

function showLocalNetworkWarning(url) {
  pendingSiteUrl = url;
  siteWarningOverlay.dataset.kind = 'local-network';
  $('#siteWarningTitle').textContent = '此地址位于本机或局域网';
  $('#siteWarningText').textContent = '本地网络页面可能访问路由器或其他设备，默认禁止。只有你确认信任这些地址后，才会启用局域网访问。';
  $('#siteWarningUrl').textContent = url;
  $('#siteWarningOpen').textContent = '启用局域网并打开';
  siteWarningOverlay.hidden = false;
  $('#siteWarningOpen').focus({ preventScroll: true });
}

async function openPendingSite() {
  if (siteWarningOverlay.dataset.kind === 'external-protocol') {
    const target = pendingSiteUrl; pendingSiteUrl = ''; siteWarningOverlay.hidden = true;
    try { await desktop.openExternalProtocol(target, true); } catch (cause) { toast(cause?.message || '未找到可打开该地址的应用。', 'error'); }
    scheduleSiteBounds(); return;
  }
  if (siteWarningOverlay.dataset.kind === 'clear-browser-data' || siteWarningOverlay.dataset.kind === 'clear-app-data') {
    const kind = siteWarningOverlay.dataset.kind;
    siteWarningOverlay.hidden = true;
    try {
      if (kind === 'clear-browser-data') {
        await desktop.clearBrowserData();
        toast('网页登录状态和浏览数据已清除。', 'success');
      } else {
        const result = await desktop.clearAppData();
        state.preferences = {};
        state.username = null;
        state.installed = new Set(['street-postcard']);
        showAuth();
        toast(result?.downloadsPreserved ? '应用数据已清除，下载文件已保留。' : '应用数据已清除。', 'success');
      }
    } catch (cause) { toast(cause?.message || '数据清理没有完成。', 'error'); }
    return;
  }
  if (siteWarningOverlay.dataset.kind === 'http') {
    const url = pendingHttpUrl;
    pendingHttpUrl = '';
    siteWarningOverlay.hidden = true;
    state.preferences.allowHttp = true;
    const host = new URL(url).hostname;
    if (state.preferences.navigationPolicy === 'allowlist' && !state.preferences.allowedHosts.includes(host)) state.preferences.allowedHosts.push(host);
    await savePreferences({ allowHttp: true, allowedHosts: state.preferences.allowedHosts });
    await navigateAddress(url, true);
    return;
  }
  if (siteWarningOverlay.dataset.kind === 'local-network') {
    const url = pendingSiteUrl;
    pendingSiteUrl = '';
    siteWarningOverlay.hidden = true;
    state.preferences.allowLocalNetwork = true;
    await savePreferences({ allowLocalNetwork: true });
    await navigateAddress(url, true);
    return;
  }
  if (siteWarningOverlay.dataset.kind === 'http-setting') {
    siteWarningOverlay.hidden = true;
    $('#allowHttpSetting').checked = true;
    await saveSettings();
    return;
  }
  if (siteWarningOverlay.dataset.kind === 'local-setting') {
    siteWarningOverlay.hidden = true;
    $('#allowLocalNetworkSetting').checked = true;
    await saveSettings();
    return;
  }
  const target = pendingSiteUrl;
  pendingSiteUrl = '';
  siteWarningOverlay.hidden = true;
  if (target) await navigateAddress(target, true);
}

function showScene() {
  stopPreview();
  sceneHomePage.scrollTop = 0;
  homeHasScrolled = false;
  showPage('scene');
  renderHeroHighlights();
  loadOwnDisplayName();
}

function showCollection({ focus = true } = {}) {
  stopPreview();
  showPage('collection');
  renderFeatures();
}

function showNetdiskTool() {
  stopPreview();
  selectToolTab(features.find(item => item.id === 'netdisk-links'));
  closeSiteAndHide();
  showPage('netdisk');
  $('#netdiskInput')?.focus({ preventScroll: true });
}

let pendingNetdiskShare = null;
function setNetdiskStatus(message, kind = '') {
  const status = $('#netdiskStatus');
  if (!status) return;
  status.textContent = String(message || '');
  status.classList.toggle('is-error', kind === 'error');
  status.classList.toggle('is-ready', kind === 'ready');
}

function renderNetdiskResult(result) {
  const list = $('#netdiskResultList');
  const provider = result?.provider;
  $('#netdiskProviderLabel').textContent = provider?.name || (result?.status === 'invalid' ? '尚未识别网盘' : '未识别平台');
  const links = Array.isArray(result?.links) ? result.links : Array.isArray(result?.directLinks) ? result.directLinks : [];
  list.innerHTML = links.length ? links.map((item, index) => `<article class="netdisk-result"><div><strong title="${escapeHtml(item.filename || item.name || `文件 ${index + 1}`)}">${escapeHtml(item.filename || item.name || `文件 ${index + 1}`)}</strong><code title="${escapeHtml(item.url)}">${escapeHtml(item.url)}</code></div><button type="button" data-netdisk-copy="${index}">复制地址</button></article>`).join('') : '<div class="netdisk-empty">没有发现可直接复制的地址。需要账户会话时，请在分享页中启用助手。</div>';
  $('#netdiskCopyAllButton').disabled = !links.length;
  $('#netdiskCopyAllButton').dataset.count = String(links.length);
  pendingNetdiskShare = result?.status === 'needs-page' && result.url && provider ? { url: result.url, provider: provider.name } : null;
  $('#netdiskOpenButton').disabled = !pendingNetdiskShare;
  return links;
}

let currentNetdiskLinks = [];
async function resolveNetdisk() {
  const input = $('#netdiskInput').value.trim();
  if (!input) { setNetdiskStatus('先粘贴网盘分享页或已经取得的下载地址。', 'error'); $('#netdiskInput').focus(); return; }
  const button = $('#netdiskResolveButton');
  button.disabled = true;
  $('#netdiskProviderLabel').textContent = '正在识别…';
  setNetdiskStatus('正在检查地址和公开的分享页内容…');
  $('#netdiskResultList').innerHTML = '<div class="netdisk-empty">正在识别，请稍候。</div>';
  try {
    const result = await desktop.resolveNetdisk(input);
    currentNetdiskLinks = renderNetdiskResult(result);
    setNetdiskStatus(result.message || '识别完成。', result.status === 'ready' ? 'ready' : result.status === 'invalid' || result.status === 'blocked' ? 'error' : '');
  } catch (cause) {
    currentNetdiskLinks = renderNetdiskResult({ status: 'invalid' });
    setNetdiskStatus(cause?.message || '网盘地址识别失败，请稍后重试。', 'error');
  } finally { button.disabled = false; }
}

async function openNetdiskShare() {
  const share = pendingNetdiskShare;
  if (!share) return;
  let parsed;
  try { parsed = parseUrl(share.url); } catch { parsed = null; }
  const provider = parsed && isSharePage(parsed) ? getProvider(parsed) : null;
  if (!provider || parsed.protocol !== 'https:') { setNetdiskStatus('分享页地址没有通过 HTTPS 网盘校验。', 'error'); return; }
  const button = $('#netdiskOpenButton');
  button.disabled = true;
  button.textContent = '正在打开分享页…';
  try {
    await navigateAddress(parsed.toString(), true);
    if (document.body.dataset.page === 'site') {
      try {
        await desktop.injectLinkSwift(activeSiteTabId);
        toast(`${provider.name}分享页已启用 LinkSwift。`);
      } catch (cause) { setNetdiskStatus(cause?.message || '页面已经打开，但助手暂时没有启用。页面载入后可再试一次。', 'error'); }
    }
  } finally { button.disabled = false; button.textContent = '打开分享页并启用助手'; }
}

async function enableLinkSwift() {
  try {
    const result = await desktop.injectLinkSwift(activeSiteTabId);
    toast(`${result.provider || '网盘'}页面已启用 LinkSwift 1.1.3。`);
  } catch (cause) { toast(cause?.message || '当前页面无法启用 LinkSwift。'); }
}

function updateSiteLinkSwiftButton() {
  if (!siteLinkSwiftButton) return;
  const provider = !sitePage.hidden && isSharePage(siteCurrentUrl) ? getProvider(siteCurrentUrl) : null;
  siteLinkSwiftButton.hidden = !provider;
  siteLinkSwiftButton.setAttribute('aria-label', provider ? `启用 ${provider.name} LinkSwift 助手` : '启用 LinkSwift 网盘助手');
  siteLinkSwiftButton.title = provider ? `启用 ${provider.name} LinkSwift 助手` : '启用 LinkSwift 网盘助手';
}

function renderBookmarkCurrentTitle(url, title) {
  const current = normalizeWebBookmarkUrl(url);
  if (!current || typeof title !== 'string' || !title.trim()) return;
  const existing = webBookmarks().find((item) => item.url === current);
  if (!existing || existing.title === title.trim()) return;
  const next = webBookmarks().map((item) => item.url === current ? { ...item, title: title.trim().slice(0, 160) } : item);
  savePreferences({ webBookmarks: next }).then(() => { if (collectionMode === 'web') renderFeatures(); }).catch(() => {});
}

function deliveryLabel(feature) {
  if (feature.kind === 'desktop-app') return '独立 Windows 窗口';
  if (feature.builtin) return '随桌面程序安装';
  if (feature.kind === 'website') return '应用内网页';
  if (featureCategory(feature) === 'steam') return '从 Steam 启动 CS2';
  return '桌面工具';
}

async function openFeature(featureId) {
  const feature = features.find((item) => item.id === featureId);
  if (!feature) return;
  if (feature.kind !== 'website' || !feature.siteUrl || feature.availability !== 'ready') selectToolTab(feature);
  stopPreview();
  state.selected = feature.id;
  renderFeatures();
  try {
    state.preferences.selectedFeature = feature.id;
    await savePreferences({ selectedFeature: feature.id, history: historyWith(feature.id) });
  } catch { /* opening a feature is still available if its local preference cannot be saved */ }
  if (feature.kind !== 'website' || !feature.siteUrl || feature.availability !== 'ready') selectToolTab(feature);

  if (feature.id === 'netdisk-links') {
    showNetdiskTool();
    return;
  }

  if (feature.kind === 'website') {
    if (!feature.siteUrl || feature.availability !== 'ready') {
      showPage('detail');
      if (mountTool(feature)) renderDetail(feature);
      return;
    }
    showSite(feature);
    return;
  }
  closeSiteAndHide();
  showPage('detail');
  if (mountTool(feature)) renderDetail(feature);
  else { renderCommunityStatus(); void loadComments(feature.id); }
}

function renderDetail(feature) {
  // Async tool work must update its own retained surface after a tab switch.
  const nodes = new Map([...detailPage.querySelectorAll('[id]')].map(node => ['#' + node.id, node]));
  const $ = selector => nodes.get(selector) || detailPage.querySelector(selector);
  const installed = state.installed.has(feature.id);
  $('#detailIcon').innerHTML = iconSvg(feature);
  $('#detailKind').textContent = typeLabel(feature);
  $('#detailTitle').textContent = feature.name;
  $('#detailSummary').textContent = feature.summary;
  $('#detailType').textContent = typeLabel(feature);
  $('#detailState').textContent = featureStatusLabel(feature);
  $('#detailDelivery').textContent = deliveryLabel(feature);
  $('#detailExplainer').textContent = feature.detail;
  const status = $('#detailStatus');
  status.textContent = $('#detailState').textContent;
  status.classList.toggle('is-installed', installed);
  status.classList.toggle('is-coming', !installed && feature.availability !== 'ready');
  status.classList.toggle('is-installing', false);
  const actions = $('#detailActions');
  $('#cs2ShareComment').hidden = feature.id !== 'cs2-bots';
  if (feature.id === 'cs2-bots') {
    actions.innerHTML = `<p class="cs2-download-note">一键安装会从官方 Release 获取并校验插件包。安装前可确认清理其他插件，并选择是否保留备份。</p><button class="action-secondary" id="downloadCs2Package" type="button">${actionSvg('open')}查看官方分享与下载说明</button><button class="action-secondary" id="netdiskCs2Package" type="button">${actionSvg('open')}用网盘工具获取下载地址</button><div class="cs2-install-controls"><label>CS2 游戏目录<input id="cs2Directory" type="text" readonly placeholder="自动识别或选择 CS2 安装目录" /></label><button class="action-secondary" id="chooseCs2Directory" type="button">选择目录</button><label>官方 ZIP 文件（可选）<input id="cs2Archive" type="text" readonly placeholder="留空时自动从官方 Release 下载" /></label><button class="action-secondary" id="chooseCs2Archive" type="button">选择 ZIP</button><p class="cs2-download-note" id="cs2ArchiveHint" role="status">选择后会自动记住，下次无需重复查找。</p><button class="action-primary" id="installCs2Package" type="button">${actionSvg('check')}一键安装并打开 Panel</button><button class="action-secondary" id="openCs2Panel" type="button">打开 Panel</button><div class="cs2-uninstall-section"><div><strong>卸下人机增强</strong><p>按官方清单移除插件文件，保留其他内容。卸载前会预览范围，并自动保存恢复备份。</p></div><button class="action-secondary cs2-danger" id="uninstallCs2Package" type="button">卸载插件…</button><p id="cs2UninstallResult" role="status" hidden></p></div></div><a class="detail-inline-note" href="${escapeHtml(feature.source)}" target="_blank" rel="noreferrer">官方源码与发布说明 · ed0ard/CS2-Bot-Improver v1.4.9</a>`;
  } else if (feature.id === 'cs2-inventory') {
    actions.innerHTML = inventoryMarkup(feature);
    bindInventoryControls($('#detailActions'));
  } else if (feature.id === 'xcmusic') {
    actions.innerHTML = xcMusicMarkup();
    bindXCMusicControls(actions, { desktop, choose: cs2InstallChoice, toast, onStatus: async result => {
      result.installed ? state.installed.add(feature.id) : state.installed.delete(feature.id);
      status.textContent = result.installed ? '已安装' : result.damaged ? '需要修复' : '可以安装';
      status.classList.toggle('is-installed', result.installed);
      $('#detailState').textContent = status.textContent;
      updateInstallationSummary();
      await desktop.saveState({ installedFeatures: [...state.installed] });
    } });
  } else if (feature.id === 'bilidesk') {
    actions.innerHTML = biliDeskMarkup();
    bindBiliDeskControls(actions, { desktop, choose: cs2InstallChoice, toast, onStatus: async result => {
      result.installed ? state.installed.add(feature.id) : state.installed.delete(feature.id);
      status.textContent = result.installed ? '已安装' : result.damaged ? '需要修复' : '可以安装';
      status.classList.toggle('is-installed', result.installed);
      $('#detailState').textContent = status.textContent;
      updateInstallationSummary();
      await desktop.saveState({ installedFeatures: [...state.installed] });
    } });
  } else if (feature.id === 'cs2-demo') {
    actions.innerHTML = demoMarkup();
    bindDemoControls(actions, { desktop, choose: cs2InstallChoice, toast, onStatus: async result => {
      for (const [id, present] of [['cs2-demo', result.demo], ['cs2-bots', result.bots], ['cs2-inventory', result.inventory]]) present ? state.installed.add(id) : state.installed.delete(id);
      status.textContent = result.demo ? '已安装' : '可安装'; status.classList.toggle('is-installed', Boolean(result.demo));
      $('#detailState').textContent = status.textContent; updateInstallationSummary(); await desktop.saveState({ installedFeatures: [...state.installed] });
    } });
  } else if (feature.id === 'netdisk-links') {
    actions.innerHTML = `<button class="action-primary" id="openNetdiskToolButton" type="button">${actionSvg('open')}打开网盘地址工具</button><a class="detail-inline-note" href="${escapeHtml(feature.source)}" target="_blank" rel="noreferrer">查看 LinkSwift 上游项目</a>`;
  } else if (feature.builtin) {
    actions.innerHTML = `<button class="action-primary" id="viewStreetButton" type="button">${actionSvg('view')}打开雨巷主页</button>`;
  } else if (installed) {
    actions.innerHTML = `<span class="action-disabled">${actionSvg('check')}已安装</span>${featureCategory(feature) === 'steam' ? '<span class="detail-inline-note">从 Steam 启动 CS2 后自动生效</span>' : ''}`;
  } else if (feature.availability === 'coming') {
    actions.innerHTML = `<button class="action-primary" id="previewInstallButton" type="button">${actionSvg('preview')}预览信封装入</button><span class="action-disabled" aria-disabled="true">安装包尚未上架</span>`;
  } else {
    actions.innerHTML = `<span class="action-disabled">暂时没有可用的安装包</span>`;
  }
  $('#previewProgress').hidden = true;
  for (const node of detailPage.querySelectorAll('[id]')) nodes.set('#' + node.id, node);
  $('#commentsPanel').hidden = feature.kind === 'website';
  if (feature.kind !== 'website') loadComments(feature.id);
  $('#viewStreetButton')?.addEventListener('click', showScene);
  $('#openNetdiskToolButton')?.addEventListener('click', showNetdiskTool);
  $('#downloadCs2Package')?.addEventListener('click', () => navigateAddress(feature.quarkUrl, true).catch((cause) => toast(cause?.message || '夸克分享页暂时无法打开。', 'error')));
  $('#cs2QuarkCommentLink')?.addEventListener('click', (event) => { event.preventDefault(); navigateAddress(feature.quarkUrl, true).catch((cause) => toast(cause?.message || '夸克分享页暂时无法打开。', 'error')); });
  $('#netdiskCs2Package')?.addEventListener('click', () => { showNetdiskTool(); $('#netdiskInput').value = feature.quarkUrl; void resolveNetdisk(); });
  const directoryInput = $('#cs2Directory');
  $('#chooseCs2Directory')?.addEventListener('click', async () => { if (directoryInput) directoryInput.dataset.chosen = 'true'; const value = await desktop.chooseCs2Directory().catch((cause) => { toast(cause?.message || '无法选择游戏目录。', 'error'); return null; }); if (value && directoryInput?.isConnected) { selectedCs2Directory = value; directoryInput.value = value; } });
  $('#chooseCs2Archive')?.addEventListener('click', async () => { const value = await desktop.chooseCs2Archive().catch((cause) => { toast(cause?.message || '无法选择 ZIP 文件。', 'error'); return null; }); if (value && $('#cs2Archive')) { $('#cs2Archive').value = value; $('#cs2Archive').dataset.chosen = 'true'; $('#cs2ArchiveHint').textContent = '已记住这个 ZIP，下次会自动选好。'; } });
  const archiveInput = $('#cs2Archive');
  void desktop.getCs2Archive?.().then((saved) => {
    if (!archiveInput?.isConnected || archiveInput.dataset.chosen) return;
    archiveInput.value = saved?.path || '';
    $('#cs2ArchiveHint').textContent = saved?.path ? (saved.available ? '已自动选好上次的 ZIP。' : '上次的 ZIP 已移动或删除，请重新选择。') : '选择后会自动记住，下次无需重复查找。';
  }).catch(() => {});
  void desktop.findCs2Directory?.().then(async value => {
    if (feature.id !== 'cs2-bots' || !value || !directoryInput?.isConnected || directoryInput.dataset.chosen || directoryInput.value) return;
    selectedCs2Directory = value; directoryInput.value = value;
    const current = await desktop.getCs2Status(value);
    if (!$('#cs2Directory')) return;
    for (const [id, present] of [['cs2-demo', current.demo], ['cs2-bots', current.bots], ['cs2-inventory', current.inventory]]) present ? state.installed.add(id) : state.installed.delete(id);
    $('#detailStatus').textContent = current.bots ? '已安装' : '可安装';
    $('#detailStatus').classList.toggle('is-installed', Boolean(current.bots));
    $('#detailState').textContent = current.bots ? '已安装' : '可安装';
    updateInstallationSummary();
    await desktop.saveState({ installedFeatures: [...state.installed] });
  }).catch(() => {});
  $('#installCs2Package')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!$('#cs2Directory').value) { toast('先选择 CS2 游戏目录。', 'warning'); return; }
    button.disabled = true;
    const originalLabel = button.innerHTML;
    button.textContent = $('#cs2Archive').value ? '正在校验并安装…' : '正在获取官方插件并安装…';
    try {
      const cleanOtherPlugins = await cs2InstallChoice('清理其他 CS2 插件？', '将清理其他插件，保留雨巷来信的饰品工坊、Demo 重玩与共享运行库。选择“否”会取消安装。请先关闭 CS2 和 Panel。', [{ label: '否，取消安装', value: false }, { label: '是，继续安装', value: true, primary: true }]);
      if (!cleanOtherPlugins) { toast('安装已取消，游戏目录没有更改。'); return; }
      const keepBackup = await cs2InstallChoice('保留文件备份？', '备份会保存在 CS2 游戏目录下的雨巷来信备份文件夹。', [{ label: '取消安装', value: null }, { label: '不保留备份', value: false }, { label: '保留备份', value: true, primary: true }]);
      if (keepBackup === null) { toast('安装已取消，游戏目录没有更改。'); return; }
      const result = await desktop.installCs2BotImprover($('#cs2Directory').value, $('#cs2Archive').value, { cleanOtherPlugins, keepBackup });
      if (result?.cancelled) { toast('安装已取消，游戏目录没有更改。'); return; } selectedCs2Directory = result.directory || $('#cs2Directory').value; $('#cs2Directory').value = selectedCs2Directory; state.installed.add('cs2-bots'); await desktop.saveState({ installedFeatures: [...state.installed] }); $('#detailStatus').textContent = '已安装'; $('#detailStatus').classList.add('is-installed'); $('#detailState').textContent = '已安装'; updateInstallationSummary(); celebrateMilestone('cs2-installed'); const backup = result?.backup ? `备份位置：${result.backup}` : ''; toast(result?.panelOpened ? `插件已安装并打开 Panel。${backup}` : `插件已安装，但 Panel 未能启动。${backup}`, result?.panelOpened ? 'success' : 'warning', 5500); if (result?.cleanupPending?.length) setTimeout(() => toast('插件已安装。部分临时文件仍被系统占用，稍后可清理。', 'warning', 6000), 5600);
    }
    catch (cause) { toast(cause?.message || '安装未完成，请检查官方 ZIP 和游戏目录。', 'error', 5000); }
    finally { button.disabled = false; button.innerHTML = originalLabel; }
  });
  $('#openCs2Panel')?.addEventListener('click', () => { const directory = $('#cs2Directory').value; if (!directory) { toast('请先选择 CS2 游戏目录。', 'warning'); return; } desktop.openCs2Panel(directory).catch((cause) => toast(cause?.message || '未找到 Panel，请先完成安装。', 'error')); });
  $('#uninstallCs2Package')?.addEventListener('click', async (event) => {
    const directory = $('#cs2Directory').value;
    if (!directory) { toast('请先选择 CS2 游戏目录。', 'warning'); return; }
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const keepConfig = await cs2InstallChoice('保留人机配置？', '保留配置方便以后重新安装；选择一并移除时，配置会随插件移入恢复备份。玩家自己添加且不在官方清单中的文件始终保留。', [{ label: '取消卸载', value: null }, { label: '一并移除配置', value: false }, { label: '保留配置', value: true, primary: true }]);
      if (keepConfig === null) return;
      const removeShared = await cs2InstallChoice('如何处理共享运行库？', 'CounterStrikeSharp 和 Metamod 可能被其他插件使用。饰品工坊或 Demo 重玩仍在时会自动保留共享运行库；其余情况建议保留。', [{ label: '取消卸载', value: null }, { label: '一并移除运行库', value: true }, { label: '保留运行库', value: false, primary: true }]);
      if (removeShared === null) return;
      button.textContent = '正在扫描文件…';
      const plan = await desktop.inspectCs2Uninstall(directory, removeShared, keepConfig);
      if (!plan.files.length && !plan.editGameinfo) { toast('没有找到可卸载的 v1.4.9 插件文件。'); return; }
      const detail = `游戏目录：${directory}\n\n将移除 ${plan.files.length} 个官方清单文件，其中 ${plan.changed} 个内容已改变。保留 ${plan.retainedShared} 个共享文件、${plan.retainedConfig} 个配置文件。${plan.editGameinfo ? '同时移除对应的 gameinfo.gi 加载入口，保留其他游戏设置。' : ''}\n所有移除的文件都会保存在游戏目录下的恢复备份。请先关闭 CS2 和 Panel。`;
      const confirmed = await cs2InstallChoice('确认卸载人机增强？', detail, [{ label: '取消卸载', value: false }, { label: '确认卸载', value: true, danger: true }]);
      if (!confirmed) return;
      button.textContent = '正在卸载并保存备份…';
      const result = await desktop.uninstallCs2BotImprover(directory, { removeShared, keepConfig, confirmed: true, fingerprint: plan.fingerprint });
      if (result.cancelled) return;
      state.installed.delete('cs2-bots');
      $('#detailStatus').textContent = '已卸载'; $('#detailStatus').classList.remove('is-installed'); $('#detailState').textContent = '已卸载';
      updateInstallationSummary();
      const message = `已移除 ${result.removed} 个插件文件。${result.backup ? `恢复备份：${result.backup}` : ''} 如需恢复 Steam 原版游戏文件，请在 Steam 中验证游戏文件完整性。`;
      const status = $('#cs2UninstallResult'); if (status) { status.hidden = false; status.textContent = message; }
      toast('人机增强已卸载，恢复备份已保留。', 'success', 5000);
      await desktop.saveState({ installedFeatures: [...state.installed] }).catch(() => toast('卸载已完成，界面状态暂未保存。', 'warning'));
    } catch (cause) { toast(cause?.message || '卸载未完成，请检查游戏目录。', 'error', 7000); }
    finally { button.disabled = false; button.textContent = '卸载插件…'; }
  });
  $('#previewInstallButton')?.addEventListener('click', () => startPreview(feature));
}

function cs2InstallChoice(title, message, choices) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'cs2-modal-overlay';
    overlay.setAttribute('role', 'presentation');
    const dialog = document.createElement('section');
    dialog.className = 'cs2-modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'cs2ModalTitle');
    const heading = document.createElement('h2'); heading.id = 'cs2ModalTitle'; heading.textContent = title;
    const copy = document.createElement('p'); copy.id = 'cs2ModalDescription'; copy.textContent = message;
    dialog.setAttribute('aria-describedby', copy.id);
    const finish = value => { overlay.remove(); previousFocus?.focus(); scheduleSiteBounds(); resolve(value); };
    const actions = document.createElement('div'); actions.className = 'cs2-modal-actions';
    for (const choice of choices) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = choice.label;
      button.className = choice.primary ? 'action-primary' : `action-secondary${choice.danger ? ' cs2-danger' : ''}`;
      button.addEventListener('click', () => finish(choice.value));
      actions.append(button);
    }
    dialog.append(heading, copy, actions); overlay.append(dialog); document.body.append(overlay);
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); finish(choices[0].value); }
      if (event.key === 'Tab') {
        const buttons = [...actions.querySelectorAll('button')];
        if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
      }
    });
    scheduleSiteBounds();
    actions.querySelector('button')?.focus();
  });
}

document.querySelector('#openSourceNoticesButton')?.addEventListener('click', async () => {
  try { await cs2InstallChoice('开源许可与致谢', await desktop.getOpenSourceNotices(), [{ label: '关闭', value: null }]); }
  catch (cause) { toast(cause?.message || '暂时无法读取许可说明。', 'error'); }
});

function goHome() {
  showScene();
}

function goCollection() {
  showCollection();
}

function scheduleSiteBounds() {
  if (boundsRaf) cancelAnimationFrame(boundsRaf);
  boundsRaf = requestAnimationFrame(() => {
    boundsRaf = 0;
    if (!siteFrameShell || sitePage.hidden || document.visibilityState === 'hidden' || document.querySelector('[aria-modal="true"]:not([hidden]), .cs2-modal-overlay')) {
      desktop?.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }).catch(() => {});
      return;
    }
    const rect = siteFrameShell.getBoundingClientRect();
    const bottom = Math.min(rect.bottom, innerHeight);
    const height = bottom - rect.top;
    const visible = rect.width > 0 && height > 0 && bottom > 0 && rect.right > 0 && rect.top < innerHeight;
    desktop?.setWebsiteBounds(visible ? { x: rect.left, y: rect.top, width: rect.width, height } : { x: 0, y: 0, width: 0, height: 0 }).catch(() => {});
  });
}

async function showSite(feature) {
  const existing = browserTabs.find(tab => tab.featureId === feature.id && tab.kind !== 'tool');
  if (existing) return activateBrowserTab(existing.id);
  const tab = createSiteTab(feature.name); tab.featureId = feature.id;
  return openSiteUrl(feature.siteUrl, feature.name, feature.approvedByUser === true);
}

async function openSiteUrl(url, title, approvedByUser = false) {
  const tab = await ensureActiveWebsiteTab(title || '新标签页');
  tab.title = String(title || (() => { try { return new URL(url).hostname; } catch { return '新标签页'; } })()).slice(0, 160);
  tab.url = url;
  tab.loading = true;
  tab.loadError = '';
  siteCurrentUrl = url;
  await desktop?.activateWebsiteTab(tab.id).catch(() => {});
  updateSitePlaceholder(tab);
  showPage('site');
  updateSiteBookmarkButton();
  updateSiteLinkSwiftButton();
  renderBrowserTabs();
  try {
    const result = await desktop.openWebsite(url, approvedByUser, tab.id);
    if (result?.url) tab.url = result.url;
    if (result?.title) tab.title = result.title;
    if (typeof result?.canGoBack === 'boolean') tab.canGoBack = result.canGoBack;
    if (typeof result?.canGoForward === 'boolean') tab.canGoForward = result.canGoForward;
    // The load event can settle the tab before this IPC result is processed.
    // Keep its completed state when a stale loading snapshot arrives later.
    if (typeof result?.loading === 'boolean' && tab.loading) tab.loading = result.loading;
    if (activeSiteTabId === tab.id && !sitePage.hidden) updateSitePlaceholder(tab);
    updateNavigationButtons();
    renderBrowserTabs();
    scheduleSiteBounds();
  } catch (cause) {
    tab.loading = false;
    tab.loadError = cause?.message || '请检查网络后重试，或返回功能目录。';
    await desktop?.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, tab.id).catch(() => {});
    if (activeSiteTabId === tab.id && !sitePage.hidden) updateSitePlaceholder(tab);
  }
}

function closeSiteAndHide() {
  desktop?.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, activeSiteTabId || null).catch(() => {});
}

async function moveAddressHistory(delta) {
  if (!sitePage.hidden) {
    const moved = delta < 0 ? await desktop.goBackWebsite(activeSiteTabId).catch(() => false) : await desktop.goForwardWebsite(activeSiteTabId).catch(() => false);
    if (moved) return;
    return;
  }
  const next = Math.max(0, Math.min(routeStack.length - 1, routeIndex + delta));
  if (next === routeIndex) return;
  routeIndex = next;
  await navigateAddress(routeStack[routeIndex], false, true);
  updateAddress(routeStack[routeIndex], false);
}

function closeSiteAndHome() {
  showCollection();
}

function setCollectionMode(mode) {
  collectionMode = ['favorites', 'history', 'all', 'web'].includes(mode) ? mode : 'favorites';
  if (collectionMode !== 'all') {
    filter = 'all';
    for (const button of $$('[data-filter]')) {
      const selected = button.dataset.filter === 'all';
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
  }
  catalogPage = 0;
  renderFeatures();
  if (document.body.dataset.page === 'collection') updateAddress(collectionAddress(), !replayingRoute);
}

function openProfile(username = state.username) {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_-]{4,24}$/.test(username)) { toast('个人页面地址无效。'); return; }
  state.profileUsername = username;
  state.profile = null;
  const own = username.toLowerCase() === String(state.username || '').toLowerCase();
  $('#profileOwnerBadge').textContent = own ? '这是你的页面' : '只读个人页面';
  $('#profileTitle').textContent = username;
  $('#profileBio').textContent = '正在读取公开资料…';
  $('#profileAvatar').textContent = username.slice(0, 1).toUpperCase();
  $('#profileEditor').hidden = !own;
  $('#profileCustom').replaceChildren();
  showPage('profile');
  desktop.getPublicProfile(username).then((result) => {
    if (state.profileUsername !== username) return;
    state.profile = result.profile || { displayName: '', bio: '', html: '', css: '' };
    const displayName = state.profile.displayName || result.account.username;
    $('#profileTitle').textContent = displayName;
    $('#profileBio').textContent = state.profile.bio || '这位雨巷来客还没有写个人介绍。';
    $('#profileFact').textContent = `真实账号 ${result.account.username} · 注册于 ${new Date(Number(result.account.createdAt) * 1000).toLocaleDateString('zh-CN')}`;
    $('#profileAvatar').textContent = [...displayName][0] || '雨';
    if (own) {
      const preserveSettingsDraft = browserTabs.some(tab => tab.kind === 'settings') && $('#accountDisplayNameSetting').value !== (state.displayName || '');
      state.displayName = state.profile.displayName || '';
      updateAccountPresentation();
      if (!preserveSettingsDraft) $('#accountDisplayNameSetting').value = state.displayName;
    }
    const iframe = document.createElement('iframe');
    iframe.className = 'profile-code-frame';
    iframe.title = `${displayName}的个人页面内容`;
    iframe.setAttribute('sandbox', '');
    const csp = "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'";
    const profileColors = document.documentElement.dataset.theme === 'light'
      ? { surface: '#ffffff', ink: '#000000', muted: '#353535', line: '#cccccc', accent: '#087f99' }
      : { surface: '#080808', ink: '#ffffff', muted: '#c8c8c8', line: '#333333', accent: '#70d9df' };
    iframe.srcdoc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:${profileColors.surface};color:${profileColors.ink};font:14px/1.7 'Microsoft YaHei UI',sans-serif} .profile-page{padding:14px;overflow-wrap:anywhere} .profile-page h2{font-size:20px;line-height:1.4;margin:0 0 12px}.profile-page h3{font-size:16px;margin:16px 0 8px}.profile-page p{margin:8px 0}.profile-page blockquote{border-left:3px solid ${profileColors.accent};margin:12px 0;padding:4px 12px;color:${profileColors.muted}} .profile-page hr{border:0;border-top:1px solid ${profileColors.line};margin:14px 0}${state.profile.css || ''}</style></head><body><main class="profile-page">${state.profile.html || '<p>这位雨巷来客还没有添加自定义内容。</p>'}</main></body></html>`;
    $('#profileCustom').replaceChildren(iframe);
    if (own) {
      $('#profileNameInput').value = state.profile.displayName || '';
      $('#profileBioInput').value = state.profile.bio || '';
      $('#profileHtmlInput').value = state.profile.html || '';
      $('#profileCssInput').value = state.profile.css || '';
    }
  }).catch((cause) => { $('#profileBio').textContent = cause?.message || '暂时无法读取公开资料。'; });
}

function profilePayload() { return { displayName: $('#profileNameInput').value.trim(), bio: $('#profileBioInput').value.trim(), html: $('#profileHtmlInput').value, css: $('#profileCssInput').value }; }

function requestMoreCatalog() {
  if (catalogPage * catalogPageSize >= catalogFilteredItems.length) return;
  catalogScrollArmed = true;
  appendCatalogBatch();
  catalogScrollArmed = false;
}

function updateAccountPresentation() {
  let entry = $('#managementEntry');
  if (!entry) { entry = document.createElement('button'); entry.id = 'managementEntry'; entry.textContent = '雨巷后台'; $('#accountPopover').prepend(entry); entry.addEventListener('click', () => { $('#accountPopover').hidden = true; showPage('management'); openManagement(desktop, cs2InstallChoice, () => showPage('scene')); }); }
  entry.hidden = !['root','admin'].includes(state.role);
  const displayName = state.displayName || state.username || '雨巷来客';
  $('#accountName').textContent = displayName;
  $('#accountAvatar').textContent = [...displayName][0] || '雨';
  $('.account-copy small').textContent = state.username ? `账号 ${state.username}` : '雨巷来信账号';
}

async function loadOwnDisplayName() {
  const username = state.username;
  if (!username) return;
  const settingsTab = browserTabs.find(tab => tab.kind === 'settings');
  const displayNameDraft = $('#accountDisplayNameSetting').value;
  const displayNameIsClean = displayNameDraft === (state.displayName || '');
  try {
    const result = await desktop.getPublicProfile(username);
    if (state.username !== username) return;
    state.profile = result.profile || { displayName: '', bio: '', html: '', css: '' };
    state.displayName = state.profile.displayName || '';
    updateAccountPresentation();
    if (browserTabs.includes(settingsTab) && displayNameIsClean && $('#accountDisplayNameSetting').value === displayNameDraft) $('#accountDisplayNameSetting').value = state.displayName;
  } catch { /* account settings remain usable if the public profile service is offline */ }
}

async function saveDisplayName() {
  const status = $('#displayNameSaveStatus');
  const button = $('#saveDisplayNameButton');
  if (!state.username) { status.textContent = '请先登录后再编辑展示名称。'; return; }
  if (!state.profile) {
    try { const result = await desktop.getPublicProfile(state.username); state.profile = result.profile || { displayName: '', bio: '', html: '', css: '' }; }
    catch (cause) { status.textContent = cause?.message || '暂时无法读取个人资料。'; return; }
  }
  button.disabled = true;
  status.textContent = '正在保存展示名称…';
  try {
    const result = await desktop.savePublicProfile({ ...state.profile, displayName: $('#accountDisplayNameSetting').value.trim() });
    state.profile = result.profile;
    state.displayName = state.profile.displayName || '';
    updateAccountPresentation();
    status.textContent = '展示名称已保存并公开。';
  } catch (cause) { status.textContent = cause?.message || '展示名称保存失败，请稍后重试。'; }
  finally { button.disabled = false; }
}

async function saveAccountChanges() {
  const button = $('#saveAccountButton');
  const status = $('#accountSaveStatus');
  const currentPassword = $('#accountCurrentPasswordSetting').value;
  const requestedUsername = $('#accountUsernameSetting').value.trim();
  const newPassword = $('#accountNewPasswordSetting').value;
  const confirmation = $('#accountConfirmPasswordSetting').value;
  const usernameChanged = requestedUsername.toLowerCase() !== String(state.username || '').toLowerCase();
  if (!usernameChanged && !newPassword) { status.textContent = '没有需要保存的账号名称或密码变更。'; return; }
  if (!currentPassword) { status.textContent = '请先输入当前密码，确认这是你的账号。'; $('#accountCurrentPasswordSetting').focus(); return; }
  if (usernameChanged && !/^[A-Za-z0-9_-]{4,24}$/.test(requestedUsername)) { status.textContent = '账号名称需为 4–24 位字母、数字、下划线或短横线。'; $('#accountUsernameSetting').focus(); return; }
  if (newPassword && (newPassword.length < 12 || newPassword.length > 128)) { status.textContent = '新密码长度需为 12–128 位。'; $('#accountNewPasswordSetting').focus(); return; }
  if (newPassword && newPassword !== confirmation) { status.textContent = '两次输入的新密码不一致。'; $('#accountConfirmPasswordSetting').focus(); return; }
  button.disabled = true;
  status.textContent = '正在安全更新账号…';
  try {
    const result = await desktop.updateAccount({ currentPassword, ...(usernameChanged ? { newUsername: requestedUsername } : {}), ...(newPassword ? { newPassword } : {}) });
    state.username = result.username;
    state.role = result.role || 'player';
    state.profileUsername = result.username;
    $('#accountUsernameSetting').value = result.username;
    $('#accountCurrentPasswordSetting').value = '';
    $('#accountNewPasswordSetting').value = '';
    $('#accountConfirmPasswordSetting').value = '';
    updateAccountPresentation();
    status.textContent = result.recoveryWarning || '账号资料已更新。其他已登录设备需要重新登录。';
    toast('账号名称或密码已更新。');
  } catch (cause) { status.textContent = cause?.message || '账号资料更新失败，请稍后重试。'; }
  finally { button.disabled = false; }
}

async function saveProfile() {
  const button = $('#profileSaveButton');
  const status = $('#profileSaveStatus');
  button.disabled = true; status.textContent = '正在保存公开资料…';
  try {
    const result = await desktop.savePublicProfile(profilePayload());
    state.profile = result.profile;
    state.displayName = state.profile.displayName || '';
    updateAccountPresentation();
    $('#accountDisplayNameSetting').value = state.displayName;
    status.textContent = '已保存，其他玩家现在可以查看。';
    openProfile(state.username);
  } catch (cause) { status.textContent = cause?.message || '保存失败，请稍后再试。'; }
  finally { button.disabled = false; }
}

function populateSettings() {
  const prefs = state.preferences;
  $('#accountUsernameSetting').value = state.username || '';
  $('#accountDisplayNameSetting').value = state.displayName || '';
  $('#accountCurrentPasswordSetting').value = '';
  $('#accountNewPasswordSetting').value = '';
  $('#accountConfirmPasswordSetting').value = '';
  $('#themeSelect').value = prefs.theme || 'dark';
  $('#navigationPolicySetting').value = prefs.navigationPolicy || 'allowlist';
  $('#allowedHostsSetting').value = (prefs.allowedHosts || []).join('\n');
  $('#blockedHostsSetting').value = (prefs.blockedHosts || []).join('\n');
  $('#allowHttpSetting').checked = prefs.allowHttp === true;
  $('#allowLocalNetworkSetting').checked = prefs.allowLocalNetwork === true;
  $('#allowPopupsSetting').checked = prefs.allowPopups === true;
  $('#allowExternalProtocolsSetting').checked = prefs.allowExternalProtocols === true;
  $('#downloadsEnabledSetting').checked = prefs.downloadsEnabled === true;
  $('#downloadBaseUrlSetting').value = prefs.downloadBaseUrl || '';
  $('#downloadDirectorySetting').value = prefs.downloadDirectory || '';
  $('#closeToTraySetting').checked = prefs.closeToTray !== false;
  $$('[data-site-permission]').forEach((checkbox) => { checkbox.checked = (prefs.allowedPermissions || []).includes(checkbox.dataset.sitePermission); });
}

function showSettings() {
  stopPreview();
  closeSiteAndHide();
  let tab = browserTabs.find(item => item.kind === 'settings');
  const isNew = !tab;
  if (isNew) {
    tab = createSiteTab('设置');
    tab.kind = 'settings';
    populateSettings();
    settingsPage.scrollTop = 0;
    for (const selector of ['#settingsSaveStatus', '#displayNameSaveStatus', '#accountSaveStatus']) $(selector).textContent = '';
  }
  activeBrowserTabId = tab.id;
  activeSiteTabId = '';
  showPage('settings');
  if (isNew) loadOwnDisplayName();
  $('#settingsTitle').focus({ preventScroll: true });
}

function resetSettingsTab() {
  browserTabs = browserTabs.filter(tab => tab.kind !== 'settings');
  clearTimeout(settingsSaveTimer); settingsSaveTimer = 0; ++settingsRevision;
  for (const input of settingsPage.querySelectorAll('input[type="password"]')) input.value = '';
}

function parseHostLines(value) { return [...new Set(value.split(/[\n,;\s]+/).map((host) => host.trim().toLowerCase()).filter(Boolean))]; }
async function saveSettings({ quiet = false } = {}) {
  const allowedHosts = parseHostLines($('#allowedHostsSetting').value);
  const blockedHosts = parseHostLines($('#blockedHostsSetting').value);
  const hostnamePattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  if ([...allowedHosts, ...blockedHosts].some((host) => !hostnamePattern.test(host))) { $('#settingsSaveStatus').textContent = '站点列表包含无效域名，请检查后重试。'; return; }
  let downloadBaseUrl;
  try { downloadBaseUrl = new URL($('#downloadBaseUrlSetting').value).toString(); if (!downloadBaseUrl.startsWith('https:')) throw new Error(); }
  catch { $('#settingsSaveStatus').textContent = '下载地址必须是完整 HTTPS 地址。'; return; }
  const downloadUrl = new URL(downloadBaseUrl);
  if (downloadBaseUrl.length > 600 || downloadUrl.username || downloadUrl.password) { $('#settingsSaveStatus').textContent = '下载地址不能包含账号密码，且长度不能超过 600 个字符。'; return; }
  const allowHttp = $('#allowHttpSetting').checked;
  const allowedPermissions = $$('[data-site-permission]:checked').map((checkbox) => checkbox.dataset.sitePermission);
  const next = {
    theme: $('#themeSelect').value, closeToTray: $('#closeToTraySetting').checked,
    navigationPolicy: $('#navigationPolicySetting').value, allowedHosts, blockedHosts,
    allowExternalProtocols: $('#allowExternalProtocolsSetting').checked,
    allowHttp, allowLocalNetwork: $('#allowLocalNetworkSetting').checked, allowPopups: $('#allowPopupsSetting').checked,
    downloadBaseUrl, downloadsEnabled: $('#downloadsEnabledSetting').checked,
    downloadDirectory: state.preferences.downloadDirectory || '', allowedPermissions,
  };
  const previous = { ...state.preferences };
  try {
    await savePreferences(next);
    applyTheme(next.theme);
    $('#settingsSaveStatus').textContent = '设置已即时保存到本机。';
    if (!quiet) toast('设置已即时保存。');
  } catch { state.preferences = previous; applyTheme(previous.theme); populateSettings(); $('#settingsSaveStatus').textContent = '无法保存设置，请检查本机磁盘空间后重试。'; }
}

function queueSettingsSave() {
  clearTimeout(settingsSaveTimer);
  const revision = ++settingsRevision;
  settingsSaveTimer = window.setTimeout(async () => {
    settingsSaveTimer = 0;
    if (revision !== settingsRevision) return;
    await saveSettings({ quiet: true });
  }, 180);
}

function startPreview(feature) {
  stopPreview();
  if (state.installed.has(feature.id)) return;
  previewFeatureId = feature.id;
  $('#previewProgress').hidden = false;
  $('#detailStatus').textContent = '安装预览';
  $('#detailStatus').classList.add('is-installing');
  let progress = 0;
  const update = () => {
    $('#progressValue').textContent = `${progress}%`;
    $('#progressLabel').textContent = progress < 100 ? `界面预览 · ${progress}%` : '预览完成 · 实际状态仍为未安装';
    $('#progressBar').style.width = `${progress}%`;
  };
  update();
  previewTimer = window.setInterval(() => {
    progress = Math.min(100, progress + 17);
    update();
    if (progress >= 100) {
      clearInterval(previewTimer);
      previewTimer = window.setTimeout(() => {
        previewTimer = 0;
        previewFeatureId = null;
        $('#detailStatus').textContent = '尚未上架';
        $('#detailStatus').classList.remove('is-installing');
        $('#progressLabel').textContent = '预览结束 · 没有修改本机安装状态';
        toast('这是动画预览，功能仍未安装。');
      }, 1450);
    }
  }, reduceMotion.matches ? 35 : 420);
}

function stopPreview() {
  if (previewTimer) clearTimeout(previewTimer);
  previewTimer = 0;
  const previousId = previewFeatureId;
  previewFeatureId = null;
  const status = $('#detailStatus');
  if (status?.classList.contains('is-installing')) {
    status.textContent = state.installed.has(state.selected) ? '已安装' : '尚未上架';
    status.classList.remove('is-installing');
    $('#previewProgress').hidden = true;
  }
}

function setReplyTarget(comment = null) {
  replyTarget = comment;
  let context = $('#commentReplyContext');
  if (!context) { context = document.createElement('div'); context.id = 'commentReplyContext'; context.className = 'comment-reply-context'; $('#commentForm').before(context); }
  context.replaceChildren(); context.hidden = !comment;
  if (comment) {
    const text = document.createElement('span'); text.textContent = `回复 ${comment.username}：${comment.body}`;
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = '取消回复'; cancel.dataset.cancelReply = 'true';
    context.append(text, cancel);
  }
  $('#commentInput').placeholder = comment ? '写下你的回复 · 最多 500 字' : '写下你的使用想法 · 最多 500 字';
  renderCommunityStatus();
}
function renderComments(comments) {
  loadedComments = comments;
  const list = $('#commentList');
  $('#commentCount').textContent = `${comments.filter(c => !c.rootId).length} 则留言 · ${comments.filter(c => c.rootId && !c.deleted).length} 条评论`;
  list.replaceChildren();
  if (!comments.length) {
    const empty = document.createElement('p');
    empty.className = 'comment-empty'; empty.textContent = '还没有留言。来说第一句吧。'; list.append(empty); return;
  }
  const byId = new Map(comments.map(c => [c.id, c]));
  const makeItem = (comment, root) => {
    const item = document.createElement('article'); item.className = 'comment-item';
    item.dataset.commentId = comment.id;
    if (comment.rootId) item.classList.add('comment-reply');
    const heading = document.createElement('div');
    const author = document.createElement('strong'); author.textContent = String(comment.username || '雨巷来客');
    const date = document.createElement('time');
    const seconds = Number(comment.createdAt);
    date.dateTime = Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString() : '';
    date.textContent = Number.isFinite(seconds) ? new Date(seconds * 1000).toLocaleDateString('zh-CN') : '';
    const body = document.createElement('p'); body.textContent = comment.deleted ? '这条内容已删除。' : String(comment.body || '');
    heading.append(author, date); item.append(heading);
    if (comment.replyToId) {
      const quoted = byId.get(comment.replyToId);
      const quote = document.createElement('blockquote'); quote.textContent = !quoted || quoted.deleted ? '引用的内容已删除' : `${quoted.username}：${quoted.body}`; item.append(quote);
    }
    item.append(body);
    const actions = document.createElement('footer'); actions.className = 'comment-actions';
    if (!comment.deleted && !root.deleted) { const reply = document.createElement('button'); reply.type = 'button'; reply.textContent = '回复'; reply.dataset.replyComment = comment.id; actions.append(reply); }
    if (comment.canDelete && !comment.deleted) { const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '删除'; remove.className = 'comment-delete'; remove.dataset.deleteComment = comment.id; actions.append(remove); }
    item.append(actions); return item;
  };
  for (const root of comments.filter(c => !c.rootId)) {
    const thread = makeItem(root, root); thread.classList.add('comment-thread');
    const replies = document.createElement('section'); replies.className = 'comment-replies'; replies.setAttribute('aria-label', '这则留言的评论');
    for (const comment of comments.filter(c => c.rootId === root.id)) replies.append(makeItem(comment, root));
    if (replies.childElementCount) thread.append(replies);
    list.append(thread);
  }
  if (commentsBefore) { const more = document.createElement('button'); more.type = 'button'; more.dataset.moreComments = 'true'; more.className = 'action-secondary'; more.textContent = '更早的留言'; list.append(more); }
}

let communityUntil = 0;
let communityBusy = false;
let communityUnlimited = false;
let communityMuteUntil = 0;
let communityMuteReason = '';
let communityTimer;
function setCommunityStatus(value) {
  if (!value) return;
  communityUnlimited = value.unlimited === true;
  communityMuteUntil = Date.now() + Math.max(0, ((value.mutedUntil || 0) - value.serverNow) * 1000);
  communityMuteReason = value.muteReason || '';
  communityUntil = communityUnlimited ? 0 : Date.now() + Math.max(0, (value.nextAllowedAt - value.serverNow) * 1000);
  renderCommunityStatus();
}
function renderCommunityStatus() {
  clearTimeout(communityTimer);
  const button = $('#commentSubmit');
  if (!button) return;
  const remaining = Math.max(0, Math.ceil((communityUntil - Date.now()) / 1000));
  button.disabled = communityBusy || remaining > 0;
  button.textContent = communityBusy ? '正在寄出…' : remaining ? `等待 ${String(Math.floor(remaining / 3600)).padStart(2,'0')}:${String(Math.floor(remaining % 3600 / 60)).padStart(2,'0')}:${String(remaining % 60).padStart(2,'0')}` : replyTarget ? '寄出回复' : '寄出留言';
  const hint = $('#communityLockHint');
  if (hint) hint.textContent = communityMuteUntil > Date.now() ? `暂时禁言至 ${new Date(communityMuteUntil).toLocaleString('zh-CN')}。${communityMuteReason}` : communityUnlimited ? '雨巷主理人 · 留言与评论不限频次' : remaining ? '留言与评论共用一小时等待时间，其他功能仍可正常使用。' : '留言与评论共用一小时等待时间，成功寄出后开始计时。';
  if (remaining) communityTimer = setTimeout(renderCommunityStatus, 1000);
}
async function loadComments(featureId, append = false) {
  const request = ++commentRequest;
  try {
    const previousRoots = append ? 0 : loadedComments.filter(c => !c.rootId).length;
    const result = await desktop.getComments(featureId, append ? commentsBefore : undefined);
    while (!append && result?.nextBefore && (result.comments || []).filter(c => !c.rootId).length < previousRoots) {
      if (request !== commentRequest || state.selected !== featureId) return;
      const next = await desktop.getComments(featureId, result.nextBefore);
      result.comments.push(...(next.comments || [])); result.nextBefore = next.nextBefore;
    }
    if (request !== commentRequest || state.selected !== featureId) return;
    setCommunityStatus(result?.community);
    commentsBefore = result?.nextBefore || null;
    renderComments(append ? [...loadedComments, ...(result?.comments || [])] : (result?.comments || []));
  } catch (cause) {
    if (request !== commentRequest) return;
    $('#commentList').innerHTML = `<p class="comment-empty">${escapeHtml(cause?.message || '留言暂时无法载入。')}</p>`;
  }
}

function setAuthMessage(message, success = false) {
  authFeedback.textContent = message;
  authFeedback.classList.toggle('is-success', success);
}

function setAuthMode(mode) {
  if (authBusy) return;
  const register = mode === 'register';
  registerForm.hidden = !register;
  loginForm.hidden = register;
  $('#authTitle').innerHTML = register ? '初次见面，<span>欢迎来信。</span>' : '欢迎回来，<span>雨巷来信。</span>';
  $('.auth-lede').textContent = register ? '创建自己的账号，让常用工具与收藏有处安放。' : '登录你的账号，继续使用熟悉的工具与收藏。';
  $$('[data-auth-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.authView === mode)));
  resetAuthPasswords();
  $$('.auth-form [aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
  setAuthMessage('');
  (register ? $('#registerUsername') : $('#loginUsername')).focus({ preventScroll: true });
}
function resetAuthPasswords() {
  for (const id of ['loginPassword','registerPassword','registerPasswordConfirm']) { const input = $('#'+id); input.value=''; input.type='password'; }
  $$('[data-password-toggle]').forEach(button=>{button.textContent='显示';button.setAttribute('aria-label','显示密码');button.setAttribute('aria-pressed','false');});
}
function setAuthBusy(value) {
  authBusy=value;
  $$('.auth-content button, .auth-form input').forEach(element=>element.disabled=value);
  $('.auth-content').setAttribute('aria-busy',String(value));
}
function invalidAuthField(id,message) { const input=$('#'+id);input.setAttribute('aria-invalid','true');setAuthMessage(message);input.focus(); }

function credentialImage(username, password) {
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 680;
  const ctx = canvas.getContext('2d', { alpha: false });
  const gradient = ctx.createLinearGradient(0, 0, 1200, 680);
  gradient.addColorStop(0, '#111111'); gradient.addColorStop(.54, '#050505'); gradient.addColorStop(1, '#1b1b1b');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
  for (let x = 22; x < 1200; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 180, 680); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.48)'; ctx.lineWidth = 2; ctx.strokeRect(36, 36, 1128, 608);
  ctx.fillStyle = '#70d9df'; ctx.font = '600 22px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText('雨巷来信  ·  私密账号卡', 86, 104);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 42px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText('请把这张图片收好', 86, 184);
  ctx.fillStyle = '#c8c8c8'; ctx.font = '22px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText('密码以明文保存在图片中。请勿公开分享或上传到公共网盘。', 86, 228);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(72, 272, 1056, 268);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.strokeRect(72, 272, 1056, 268);
  ctx.fillStyle = '#c8c8c8'; ctx.font = '20px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText('登录账号', 110, 330);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 37px "Cascadia Mono", Consolas, monospace'; ctx.fillText(username, 110, 378);
  ctx.fillStyle = '#c8c8c8'; ctx.font = '20px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText('明文密码', 110, 442);
  ctx.fillStyle = '#70d9df'; ctx.font = '600 29px "Cascadia Mono", Consolas, monospace'; ctx.fillText(password, 110, 490, 980);
  ctx.fillStyle = '#a6a6a6'; ctx.font = '16px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'; ctx.fillText(`生成时间  ${new Date().toLocaleString('zh-CN')}`, 86, 602);
  return canvas.toDataURL('image/png');
}

function openCredentialDialog(dataUrl, savedPath, saveError = '') {
  credentialDataUrl = dataUrl || credentialDataUrl;
  $('#credentialsImage').src = credentialDataUrl;
  $('#credentialsPath').textContent = savedPath || saveError || '账号已登录；请立即重试保存账号图片。';
  $('#credentialRetryButton').hidden = !saveError;
  $('#credentialOpenButton').hidden = !savedPath;
  credentialsOverlay.hidden = false;
  $('#credentialDoneButton').focus({ preventScroll: true });
}

async function savePendingCredentials() {
  if (!pendingCredentials) return;
  if ($('#credentialRetryButton').disabled) return;
  $('#credentialRetryButton').disabled=true;$('#credentialDoneButton').disabled=true;
  try {
    const result = await desktop.saveCredentialImage(pendingCredentials.dataUrl, pendingCredentials.username);
    lastCredentialPath = result.path;
    $('#credentialsPath').textContent = result.path;
    $('#credentialRetryButton').hidden = true;
    $('#credentialOpenButton').hidden = false;
    credentialsOverlay.dataset.celebrate = 'true';
    setAuthMessage('新账号已经登录，账号图片已保存到本机图片文件夹。', true);
  } catch (cause) {
    $('#credentialsPath').textContent = `保存失败：${cause?.message || '请检查图片文件夹权限后重试。'}`;
    $('#credentialRetryButton').hidden = false;
    $('#credentialOpenButton').hidden = true;
  }
  finally { $('#credentialRetryButton').disabled=false;$('#credentialDoneButton').disabled=$('#credentialTextButton').dataset.saving==='true'; }
}

function enterHome(profile) {
  if (state.username && state.username !== profile.username) {
    resetSettingsTab();
    browserTabs = browserTabs.filter(tab => tab.kind !== 'tool');
    toolSurfaces.clear(); mountedToolId = ''; replyTarget = null; loadedComments = []; commentsBefore = null;
    ++commentRequest;
    detailPage.replaceChildren(...detailTemplate.map(node => node.cloneNode(true)));
  }
  state.username = profile.username;
  state.role = profile.role || 'player';
  setCommunityStatus(profile.community || { unlimited: state.role === 'root', nextAllowedAt: 0, serverNow: Date.now() / 1000 });
  state.displayName = profile.displayName || state.displayName || '';
  state.installed = new Set(Array.isArray(profile.installedFeatures) ? profile.installedFeatures : ['street-postcard']);
  state.installed.add('street-postcard');
  if (profile.preferences) state.preferences = { ...state.preferences, ...profile.preferences };
  applyTheme(state.preferences.theme);
  state.selected = state.preferences.selectedFeature || 'street-postcard';
  if (!features.some((feature) => feature.id === state.selected)) state.selected = 'street-postcard';
  state.preferences.selectedFeature = state.selected;
  updateAccountPresentation();
  authScreen.hidden = true;
  updateInstallationSummary();
  renderFeatures();
  renderHeroHighlights();
  showPage('scene');
  renderHeroHighlights();
}

async function submitLogin(event) {
  event.preventDefault();
  if (authBusy) return;
  if (!/^[A-Za-z0-9_-]{4,24}$/.test($('#loginUsername').value.trim())) return invalidAuthField('loginUsername','请输入 4–24 位有效账号。');
  if (!$('#loginPassword').value) return invalidAuthField('loginPassword','请输入密码。');
  setAuthBusy(true); setAuthMessage('正在验证账号…');
  try {
    const username = $('#loginUsername').value.trim();
    const password = $('#loginPassword').value;
    const profile = await desktop.login({ username, password });
    resetAuthPasswords();
    enterHome(profile);
    toast(profile.recoveryWarning || '欢迎回到雨巷来信。');
  } catch (cause) { setAuthMessage(cause?.message || '登录暂时没有完成，请稍后重试。'); }
  finally { setAuthBusy(false); }
}

async function submitRegister(event) {
  event.preventDefault();
  if (authBusy) return;
  const username=$('#registerUsername').value.trim(), password=$('#registerPassword').value;
  if (!/^[A-Za-z0-9_-]{4,24}$/.test(username) || username.toLowerCase()==='__deleted__') return invalidAuthField('registerUsername','账号需为 4–24 位字母、数字、下划线或短横线。');
  if (password.length<12 || password.length>128) return invalidAuthField('registerPassword','密码长度需为 12–128 位。');
  if (password!==$('#registerPasswordConfirm').value) return invalidAuthField('registerPasswordConfirm','两次输入的密码不一致，请重新确认。');
  setAuthBusy(true); setAuthMessage('正在创建账号…');
  try { const profile=await desktop.registerAccount({username,password});resetAuthPasswords();enterHome(profile);toast('账号已创建，欢迎来到雨巷。','success'); }
  catch(cause) { setAuthMessage(cause?.message || '注册未完成，请稍后重试。'); }
  finally { setAuthBusy(false); }
}
async function submitQuickRegister(event) {
  event.preventDefault();
  if (authBusy) return;
  setAuthBusy(true); setAuthMessage('正在生成账号并安全登录…');
  try {
    const credentials = await desktop.registerAccount();
    enterHome(credentials.profile);
    const dataUrl = credentialImage(credentials.username, credentials.password);
    pendingCredentials = { username: credentials.username, dataUrl };
    $('#credentialTextStatus').textContent = '';
    $('#credentialTextButton').disabled = false;
    $('#credentialTextButton').textContent = '保存为 TXT 文本';
    openCredentialDialog(dataUrl, '正在保存账号图片…');
    await savePendingCredentials();
  } catch (cause) { setAuthMessage(cause?.message || '注册暂时没有完成，请稍后重试。'); }
  finally { setAuthBusy(false); }
}

function showAuth() {
  if ($('#allTabsDialog').open) closeAllTabs();
  resetSettingsTab();
  desktop?.developerAvailable?.().then(available => { $('#developerLoginButton').hidden = !available; }).catch(() => {});
  credentialsOverlay.hidden = true;
  showPage('none');
  authScreen.hidden = false;
  setAuthMode('login');
}

async function boot() {
  const settingsGrid = settingsPage?.querySelector('.settings-grid');
  if (settingsGrid && !$('#privacyToolsCard')) {
    settingsGrid.insertAdjacentHTML('beforeend', '<section class="settings-card privacy-tools-card" id="privacyToolsCard"><h2>隐私与本机数据</h2><p>清除站点数据可退出网页登录状态；清除应用数据会退出雨巷账号并重置本机偏好。</p><div class="privacy-tools-actions"><button type="button" id="clearBrowserDataButton">清除网页浏览数据</button><button type="button" id="clearAppDataButton">清除全部应用数据</button></div></section>');
  }
  featureGrid.addEventListener('wheel', (event) => { if (event.deltaY > 0) requestMoreCatalog(); }, { passive: true });
  featureGrid.addEventListener('touchstart', (event) => { featureGrid.dataset.touchY = String(event.touches[0]?.clientY || 0); }, { passive: true });
  featureGrid.addEventListener('touchend', (event) => {
    const start = Number(featureGrid.dataset.touchY || 0);
    const end = Number(event.changedTouches[0]?.clientY || start);
    if (start - end > 24) requestMoreCatalog();
  }, { passive: true });
  featureGrid.addEventListener('click', (event) => {
    const bookmarkDelete = event.target.closest('[data-bookmark-delete]');
    if (bookmarkDelete) {
      const next = webBookmarks().filter((item) => item.url !== bookmarkDelete.dataset.bookmarkDelete);
      savePreferences({ webBookmarks: next }).then(() => { renderFeatures(); toast('已删除网页收藏。'); }).catch(() => toast('无法保存网页收藏变更。'));
      return;
    }
    const bookmarkOpen = event.target.closest('[data-bookmark-open]');
    if (bookmarkOpen) { openWebBookmark(bookmarkOpen.dataset.bookmarkOpen).catch((cause) => toast(cause?.message || '网页暂时无法打开。')); return; }
    const favorite = event.target.closest('[data-favorite-id]');
    if (favorite) { event.stopPropagation(); toggleFavorite(favorite.dataset.favoriteId); return; }
    const card = event.target.closest('[data-feature-id]');
    if (card) openFeature(card.dataset.featureId);
  });
  const handleEnvelopeAction = (event) => {
    const favorite = event.target.closest('[data-favorite-id]');
    if (favorite) { event.stopPropagation(); toggleFavorite(favorite.dataset.favoriteId, { animateHome: true }); return; }
    const card = event.target.closest('[data-feature-id]');
    if (card) openEnvelopeFeature(card.dataset.featureId);
  };
  $('#sceneFeatureRail')?.addEventListener('click', handleEnvelopeAction);
  $('#homeLoadMore')?.addEventListener('click', loadMoreHomeFeatures);
  $('#homeToolSearch').addEventListener('input', renderHeroHighlights);
  $('#clearHomeToolSearch').addEventListener('click', () => {
    const search = $('#homeToolSearch');
    search.value = '';
    search.focus({ preventScroll: true });
    renderHeroHighlights();
  });
  sceneHomePage?.addEventListener('scroll', () => {
    if (sceneHomePage.scrollTop > 24) homeHasScrolled = true;
    if (homeHasScrolled && sceneHomePage.scrollTop + sceneHomePage.clientHeight >= sceneHomePage.scrollHeight - 220) loadMoreHomeFeatures();
  }, { passive: true });
  if ('IntersectionObserver' in window && $('#homeLoadMore')) {
    homeLoadObserver = new IntersectionObserver((entries) => {
      if (homeHasScrolled && entries.some((entry) => entry.isIntersecting)) loadMoreHomeFeatures();
    }, { root: sceneHomePage, rootMargin: '0px 0px 72px', threshold: 0 });
    homeLoadObserver.observe($('#homeLoadMore'));
  }
  historyGrid?.addEventListener('click', handleEnvelopeAction);
  const activateCollectionCard = (event) => {
    if (event.target.closest('button, a')) return;
    const featureCard = event.target.closest('[data-feature-card]');
    if (featureCard) { openFeature(featureCard.dataset.featureCard); return; }
    const bookmarkCard = event.target.closest('[data-bookmark-card]');
    if (bookmarkCard) openWebBookmark(bookmarkCard.dataset.bookmarkCard).catch((cause) => toast(cause?.message || '网页暂时无法打开。'));
  };
  featureGrid?.addEventListener('click', activateCollectionCard);
  historyGrid?.addEventListener('click', activateCollectionCard);
  const activateWithKeyboard = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('[data-feature-card], [data-bookmark-card]');
    if (!card || event.target !== card) return;
    event.preventDefault();
    if (card.dataset.featureCard) openFeature(card.dataset.featureCard);
    else openWebBookmark(card.dataset.bookmarkCard).catch((cause) => toast(cause?.message || '网页暂时无法打开。'));
  };
  featureGrid?.addEventListener('keydown', activateWithKeyboard);
  historyGrid?.addEventListener('keydown', activateWithKeyboard);
  // Local tool links use the same policy, tabs and error feedback as the address bar.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || !/^https?:/i.test(link.getAttribute('href') || '')) return;
    event.preventDefault();
    navigateAddress(link.href).catch(cause => toast(cause?.message || '页面暂时无法打开。', 'error'));
  });
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    showCollection({ focus: false });
    setFilter(button.dataset.filter);
  });
  $('#sceneNavButton')?.addEventListener('click', showScene);
  $('#collectionNavButton')?.addEventListener('click', () => showCollection());
  $('#profileNavButton')?.addEventListener('click', () => openProfile());
  $('#newBrowserTabButton')?.addEventListener('click', () => createBlankBrowserTab().catch(() => toast('新标签页暂时无法创建。', 'error')));
  $('#allTabsButton').addEventListener('click', () => showAllTabs().catch(() => { closeAllTabs(); toast('标签页列表暂时无法打开。', 'error'); }));
  $('#allTabsClose').addEventListener('click', closeAllTabs);
  $('#allTabsDialog').addEventListener('cancel', event => { event.preventDefault(); closeAllTabs(); });
  $('#allTabsDialog').addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
  $('#allTabsDialog').addEventListener('click', event => { if (event.target === event.currentTarget) { const b = event.currentTarget.getBoundingClientRect(); if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) closeAllTabs(); } });
  $('#allTabsList').addEventListener('click', event => {
    const close = event.target.closest('[data-overview-close]');
    if (close) { closeBrowserTab(close.dataset.overviewClose).catch(() => toast('这个标签页暂时无法关闭。', 'error')); return; }
    const tab = event.target.closest('[data-overview-tab]');
    if (tab) { closeAllTabs(); activateBrowserTab(tab.dataset.overviewTab).catch(() => toast('这个标签页暂时无法打开。', 'error')); }
  });
  $('#websiteTabs').addEventListener('wheel', event => {
    const list = event.currentTarget;
    if (list.scrollWidth > list.clientWidth && Math.abs(event.deltaY) > Math.abs(event.deltaX)) { event.preventDefault(); list.scrollLeft += event.deltaY; }
  }, { passive: false });
  $('#browserTabs')?.addEventListener('click', (event) => {
    const close = event.target.closest('[data-close-browser-tab]');
    if (close) { closeBrowserTab(close.dataset.closeBrowserTab).catch(() => {}); return; }
    const tab = event.target.closest('[data-browser-tab]');
    if (tab) activateBrowserTab(tab.dataset.browserTab).catch(() => {});
  });
  let draggedTabId = '';
  $('#websiteTabs')?.addEventListener('dragstart', (event) => {
    const tab = event.target.closest('[data-sort-tab]');
    if (!tab) return;
    draggedTabId = tab.dataset.sortTab;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', draggedTabId);
    tab.classList.add('is-dragging');
  });
  $('#websiteTabs')?.addEventListener('dragend', () => { draggedTabId = ''; $$('.browser-tab').forEach((tab) => tab.classList.remove('is-dragging', 'drop-before', 'drop-after')); });
  $('#websiteTabs')?.addEventListener('dragover', (event) => {
    const target = event.target.closest('[data-sort-tab]');
    if (!draggedTabId || !target || target.dataset.sortTab === draggedTabId) return;
    event.preventDefault();
    const rect = target.getBoundingClientRect();
    target.classList.toggle('drop-before', event.clientX < rect.left + rect.width / 2);
    target.classList.toggle('drop-after', event.clientX >= rect.left + rect.width / 2);
  });
  $('#websiteTabs')?.addEventListener('drop', (event) => {
    const target = event.target.closest('[data-sort-tab]');
    if (!draggedTabId || !target || target.dataset.sortTab === draggedTabId) return;
    event.preventDefault();
    const from = browserTabs.findIndex((tab) => tab.id === draggedTabId);
    const to = browserTabs.findIndex((tab) => tab.id === target.dataset.sortTab);
    if (from < 0 || to < 0) return;
    const [moved] = browserTabs.splice(from, 1);
    browserTabs.splice(to + (event.clientX >= target.getBoundingClientRect().left + target.offsetWidth / 2 ? 1 : 0), 0, moved);
    renderBrowserTabs();
  });
  $('#favoritesModeButton')?.addEventListener('click', () => setCollectionMode('favorites'));
  $('#historyModeButton')?.addEventListener('click', () => setCollectionMode('history'));
  $('#allFeaturesModeButton')?.addEventListener('click', () => setCollectionMode('all'));
  $('#webBookmarksModeButton')?.addEventListener('click', () => setCollectionMode('web'));
  $('#openHistoryButton')?.addEventListener('click', () => { setCollectionMode('history'); $('#historyModeButton')?.focus({ preventScroll: true }); });
  $('#settingsButton')?.addEventListener('click', showSettings);
  $$('[data-page="scene"]').forEach((button) => button.addEventListener('click', showScene));
  $('#profileSaveButton')?.addEventListener('click', saveProfile);
  $('#saveDisplayNameButton')?.addEventListener('click', saveDisplayName);
  $('#saveAccountButton')?.addEventListener('click', saveAccountChanges);
  $('#saveSettingsButton')?.addEventListener('click', saveSettings);
  $('#themeSelect')?.addEventListener('change', (event) => applyTheme(event.currentTarget.value));
  settingsPage?.addEventListener('input', (event) => {
    if (event.target.closest('.account-settings-card')) return;
    queueSettingsSave();
  });
  settingsPage?.addEventListener('change', (event) => {
    if (event.target.closest('.account-settings-card')) return;
    if (event.target.id === 'themeSelect') applyTheme(event.target.value);
    queueSettingsSave();
  });
  $('#chooseDownloadDirectoryButton')?.addEventListener('click', async () => {
    try {
      const directory = await desktop.chooseDownloadDirectory();
      if (directory) {
        const previous = state.preferences.downloadDirectory;
        state.preferences.downloadDirectory = directory;
        $('#downloadDirectorySetting').value = directory;
        try { await savePreferences({ downloadDirectory: directory }); $('#settingsSaveStatus').textContent = '下载文件夹已更新。'; }
        catch { state.preferences.downloadDirectory = previous; $('#downloadDirectorySetting').value = previous; $('#settingsSaveStatus').textContent = '无法保存下载文件夹，请检查本机磁盘空间。'; }
      }
    } catch (cause) { $('#settingsSaveStatus').textContent = cause?.message || '无法选择网页下载文件夹。'; }
  });
  $('#openDownloadBaseUrlButton')?.addEventListener('click', () => navigateAddress($('#downloadBaseUrlSetting').value));
  $('#addressForm')?.addEventListener('submit', (event) => { event.preventDefault(); navigateAddress($('#appAddressInput').value); });
  $('#appAddressInput')?.addEventListener('keydown', (event) => { if (event.key === 'Escape') { updateAddress(routeStack[routeIndex], false); event.currentTarget.blur(); } });
  $('#addressBack')?.addEventListener('click', () => moveAddressHistory(-1));
  $('#addressForward')?.addEventListener('click', () => moveAddressHistory(1));
  $('#addressRefresh')?.addEventListener('click', () => !sitePage.hidden ? desktop.reloadWebsite(activeSiteTabId).catch(() => {}) : navigateAddress(routeStack[routeIndex], false, true));
  $('#siteWarningOpen')?.addEventListener('click', openPendingSite);
  $('#siteWarningCancel')?.addEventListener('click', () => {
    if (siteWarningOverlay.dataset.kind === 'http') $('#allowHttpSetting').checked = false;
    if (siteWarningOverlay.dataset.kind === 'local-network') $('#allowLocalNetworkSetting').checked = false;
    pendingSiteUrl = ''; pendingHttpUrl = ''; siteWarningOverlay.hidden = true; scheduleSiteBounds();
  });
  $('#allowHttpSetting')?.addEventListener('change', (event) => {
    if (event.currentTarget.checked && !state.preferences.allowHttp) {
      event.currentTarget.checked = false;
      pendingHttpUrl = '';
      siteWarningOverlay.dataset.kind = 'http-setting';
      $('#siteWarningTitle').textContent = '开启 HTTP 明文网页';
      $('#siteWarningText').textContent = 'HTTP 站点不会加密传输内容。启用后会允许你访问明确许可的 HTTP 域名。';
      $('#siteWarningUrl').textContent = '仅使用你信任的地址';
      $('#siteWarningOpen').textContent = '确认开启 HTTP';
      siteWarningOverlay.hidden = false;
    }
  });
  $('#allowLocalNetworkSetting')?.addEventListener('change', (event) => {
    if (event.currentTarget.checked && !state.preferences.allowLocalNetwork) {
      event.currentTarget.checked = false;
      siteWarningOverlay.dataset.kind = 'local-setting';
      $('#siteWarningTitle').textContent = '开启本机与局域网访问';
      $('#siteWarningText').textContent = '本机和局域网网页可能访问路由器与附近设备。只在你信任相关地址时启用。';
      $('#siteWarningUrl').textContent = '仅应用于 HTTP / HTTPS 地址';
      $('#siteWarningOpen').textContent = '确认开启局域网';
      siteWarningOverlay.hidden = false;
    }
  });
  catalogPagination?.addEventListener('click', appendCatalogBatch);
  $('#openCollectionButton')?.addEventListener('click', () => showCollection());
  $('#heroCollectionButton')?.addEventListener('click', () => showCollection());
  $$('[data-hero-jump]').forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.heroJump || 'all';
    setFilter(next);
    showCollection({ focus: false });
  }));
  $('#sceneResetButton')?.addEventListener('click', showScene);
  siteBookmarkButton?.addEventListener('click', () => toggleWebBookmark());
  siteLinkSwiftButton?.addEventListener('click', enableLinkSwift);
  $('#netdiskBack')?.addEventListener('click', goCollection);
  $('#netdiskResolveButton')?.addEventListener('click', resolveNetdisk);
  $('#netdiskOpenButton')?.addEventListener('click', openNetdiskShare);
  $('#netdiskClearButton')?.addEventListener('click', () => { $('#netdiskInput').value = ''; currentNetdiskLinks = []; pendingNetdiskShare = null; $('#netdiskProviderLabel').textContent = '等待粘贴链接'; $('#netdiskResultList').innerHTML = '<div class="netdisk-empty">识别出的下载地址会显示在这里。</div>'; $('#netdiskCopyAllButton').disabled = true; $('#netdiskOpenButton').disabled = true; setNetdiskStatus('输入已清空。'); $('#netdiskInput').focus(); });
  $('#netdiskResultList')?.addEventListener('click', async (event) => { const button = event.target.closest('[data-netdisk-copy]'); if (!button) return; const item = currentNetdiskLinks[Number(button.dataset.netdiskCopy)]; if (!item?.url) return; try { await desktop.copyText(item.url); toast('下载地址已复制。'); } catch { toast('复制失败，请手动选择地址。'); } });
  $('#netdiskCopyAllButton')?.addEventListener('click', async () => { if (!currentNetdiskLinks.length) return; try { await desktop.copyText(currentNetdiskLinks.map((item) => item.url).join('\n')); toast(`已复制 ${currentNetdiskLinks.length} 个地址。`); } catch { toast('复制失败，请手动选择地址。'); } });
  $('#siteGoBack')?.addEventListener('click', () => desktop.goBackWebsite(activeSiteTabId).catch(() => {}));
  $('#siteGoForward')?.addEventListener('click', () => desktop.goForwardWebsite(activeSiteTabId).catch(() => {}));
  $('#siteReload')?.addEventListener('click', async () => {
    sitePlaceholder.hidden = false; $('#sitePlaceholderTitle').textContent = '正在重新载入';
    try { await desktop.reloadWebsite(activeSiteTabId); }
    catch (cause) { $('#sitePlaceholderTitle').textContent = '暂时无法载入'; $('#sitePlaceholderText').textContent = cause?.message || '请稍后重试。'; }
  });
  $('#minimizeButton').addEventListener('click', () => desktop?.minimize());
  $('#trayButton')?.addEventListener('click', () => desktop?.minimizeToTray());
  $('#maximizeButton')?.addEventListener('click', async (event) => {
    const maximized = await desktop?.maximize();
    setMaximizedButton(event.currentTarget, maximized);
  });
  $('#exitButton')?.addEventListener('click', () => desktop?.quit());
  $('#closeButton')?.addEventListener('click', () => desktop?.closeToTray());
  $('#downloadFolderButton')?.addEventListener('click', () => showDownloads().catch((cause) => toast(cause?.message || '无法读取下载记录。', 'error')));
  const closeDownloads = closeDownloadsDialog;
  $('#downloadsClose')?.addEventListener('click', closeDownloads);
  $('#downloadsOverlay')?.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const buttons = [...$('#downloadsOverlay').querySelectorAll('button:not(:disabled)')];
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  $('#downloadsOverlay')?.addEventListener('click', (event) => { if (event.target.id === 'downloadsOverlay') closeDownloads(); });
  $('#downloadsFolderOpen')?.addEventListener('click', async () => { try { await desktop.openDownloadDirectory(); } catch (cause) { toast(cause?.message || '下载文件夹不可用，请在设置中重新选择。', 'error'); } });
  $('#downloadsList')?.addEventListener('click', async (event) => {
    const action = event.target.closest('[data-download-action]');
    const open = event.target.closest('[data-download-open]');
    if (!action && !open) return;
    try {
      if (action && !await desktop.controlDownload(action.dataset.downloadId, action.dataset.downloadAction)) {
        toast('下载状态已变化，请查看最新进度。', 'warning');
      }
      if (open) await desktop.openDownloadedFile(open.dataset.downloadOpen);
      renderDownloads(await desktop.listDownloads());
    } catch (cause) { toast(cause?.message || '下载操作未完成。', 'error'); }
  });
  $('#clearBrowserDataButton')?.addEventListener('click', () => showDataClearConfirmation('clear-browser-data'));
  $('#clearAppDataButton')?.addEventListener('click', () => showDataClearConfirmation('clear-app-data'));
  $('#openDownloadDirectorySettingButton')?.addEventListener('click', async () => {
    try { await desktop.openDownloadDirectory(); }
    catch (cause) { $('#settingsSaveStatus').textContent = cause?.message || '下载文件夹不可用，请重新选择。'; }
  });
  $('#authMinimizeButton').addEventListener('click', () => desktop?.minimize());
  $('#authTrayButton')?.addEventListener('click', () => desktop?.minimizeToTray());
  $('#authExitButton')?.addEventListener('click', () => desktop?.quit());
  loginForm.addEventListener('submit', submitLogin);
  const developerButton = $('#developerLoginButton');
  desktop?.developerAvailable?.().then(available => { developerButton.hidden = !available; }).catch(() => {});
  developerButton.addEventListener('click', async () => {
    if (authBusy) return;
    setAuthBusy(true); setAuthMessage('正在使用本机保存的主理人账号…');
    try { enterHome(await desktop.developerLogin()); toast('欢迎回来，雨巷主理人。'); }
    catch (cause) { setAuthMessage(cause?.message || '主理人登录未完成，请稍后重试。'); }
    finally { setAuthBusy(false); }
  });
  registerForm.addEventListener('submit', submitRegister);
  $('#quickRegisterButton').addEventListener('click', submitQuickRegister);
  $$('[data-password-toggle]').forEach(button=>button.addEventListener('click',()=>{const input=$('#'+button.dataset.passwordToggle);const visible=input.type==='password';input.type=visible?'text':'password';button.textContent=visible?'隐藏':'显示';button.setAttribute('aria-label',visible?'隐藏密码':'显示密码');button.setAttribute('aria-pressed',String(visible));}));
  $$('.auth-form input').forEach(input=>input.addEventListener('input',()=>input.removeAttribute('aria-invalid')));
  $$('[data-auth-view]').forEach((button) => button.addEventListener('click', () => setAuthMode(button.dataset.authView)));
  $('#credentialRetryButton').addEventListener('click', savePendingCredentials);
  $('#credentialDoneButton').addEventListener('click', () => {
    if ($('#credentialTextButton').dataset.saving === 'true' || $('#credentialRetryButton').disabled) return;
    credentialsOverlay.hidden = true;
    if (credentialsOverlay.dataset.celebrate) { delete credentialsOverlay.dataset.celebrate; celebrateMilestone('account-created'); }
    pendingCredentials = null;
    desktop.forgetGeneratedCredentials?.().catch(()=>{});
    credentialDataUrl = null;
    $('#credentialsImage').removeAttribute('src');
    $('#openCollectionButton')?.focus({ preventScroll: true });
  });
  $('#credentialTextButton').addEventListener('click', async () => {
    const button=$('#credentialTextButton');
    if (!pendingCredentials || button.dataset.saving==='true') return;
    button.dataset.saving='true';button.disabled=true;$('#credentialDoneButton').disabled=true;
    $('#credentialTextStatus').textContent='正在保存 TXT 文本…';
    try { const result=await desktop.saveCredentialText();lastCredentialPath=result.path;$('#credentialTextStatus').textContent='TXT 已保存：'+result.path;button.textContent='TXT 已保存';$('#credentialOpenButton').hidden=false; }
    catch(cause) { $('#credentialTextStatus').textContent='TXT 保存失败：'+(cause?.message || '请重试。');button.disabled=false; }
    finally { delete button.dataset.saving;$('#credentialDoneButton').disabled=$('#credentialRetryButton').disabled; }
  });
  credentialsOverlay.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const buttons=[...credentialsOverlay.querySelectorAll('button')].filter(button=>!button.hidden&&!button.disabled);
    if(!buttons.length){event.preventDefault();return;}
    if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus();}
    else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus();}
  });
  $('#credentialOpenButton').addEventListener('click', async () => {
    try { if (lastCredentialPath) await desktop.showCredentialImage(lastCredentialPath); }
    catch (cause) { $('#credentialsPath').textContent = cause?.message || '无法打开账号图片所在文件夹。'; }
  });
  $('#accountMenuButton').addEventListener('click', () => {
    const popover = $('#accountPopover'); popover.hidden = !popover.hidden;
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#accountCard')) $('#accountPopover').hidden = true;
  });
  $('#openCredentialsButton').addEventListener('click', async () => {
    $('#accountPopover').hidden = true;
    try {
      const latest = await desktop.latestCredentialImage();
      if (!latest) { toast('还没有找到账号图片。'); return; }
      lastCredentialPath = latest;
      await desktop.showCredentialImage(latest);
    } catch (cause) { toast(cause?.message || '无法打开账号图片。'); }
  });
  $('#logoutButton').addEventListener('click', async () => {
    $('#accountPopover').hidden = true;
    try { await desktop.logout(); state.username = null; showAuth(); }
    catch (cause) { toast(cause?.message || '切换账号暂时没有完成。'); }
  });
  document.addEventListener('submit', async (event) => {
    if (event.target.id !== 'commentForm') return;
    event.preventDefault();
    const feature = features.find((item) => item.id === state.selected);
    const body = $('#commentInput').value.trim();
    if (!feature || !body || communityBusy || communityUntil > Date.now()) return;
    communityBusy = true;
    const submit = $('#commentSubmit'); submit.disabled = true; submit.textContent = '正在寄出…';
    try {
      const result = await desktop.addComment(feature.id, body, replyTarget?.id);
      setCommunityStatus(result?.community);
      if (state.selected !== feature.id) return;
      $('#commentInput').value = ''; setReplyTarget();
      await loadComments(feature.id);
      if (result?.comment && !$('#commentList .comment-item')) renderComments([result.comment]);
      toast('留言已经寄出。');
    } catch (cause) { toast(cause?.message || '留言暂时没有寄出，请稍后再试。'); if (state.selected === feature.id) await loadComments(feature.id); }
    finally { communityBusy = false; renderCommunityStatus(); }
  });
  document.addEventListener('click', async event => {
    if (event.target.closest('[data-cancel-reply]')) { setReplyTarget(); return; }
    const reply = event.target.closest('[data-reply-comment]');
    if (reply) { setReplyTarget(loadedComments.find(c => String(c.id) === reply.dataset.replyComment)); $('#commentInput').focus(); return; }
    const more = event.target.closest('[data-more-comments]');
    if (more) { more.disabled = true; await loadComments(state.selected, true); return; }
    const remove = event.target.closest('[data-delete-comment]');
    if (!remove) return;
    const featureId = state.selected; const id = Number(remove.dataset.deleteComment);
    const confirmed = await cs2InstallChoice('删除这条内容？', '删除后将无法恢复。其他人的评论会保留，引用处会显示内容已删除。', [{ label: '保留内容', value: false }, { label: '确认删除', value: true, danger: true }]);
    if (!confirmed) return;
    remove.disabled = true;
    try { await desktop.deleteComment(featureId, id); if (state.selected === featureId) { if (replyTarget?.id === id) setReplyTarget(); await loadComments(featureId); } toast('内容已删除。'); }
    catch (cause) { toast(cause?.message || '删除失败，请稍后再试。', 'error'); remove.disabled = false; }
  });
  new ResizeObserver(scheduleSiteBounds).observe(siteFrameShell);
  window.addEventListener('resize', scheduleSiteBounds);
  window.addEventListener('scroll', scheduleSiteBounds, true);
  document.addEventListener('visibilitychange', scheduleSiteBounds);
  desktop?.onSiteFailed((details) => {
    const tab = browserTabs.find((item) => item.id === details?.tabId);
    if (!tab) return;
    tab.loading = false;
    tab.loadError = details?.description || '检查网络后可重新载入，或者返回功能目录。';
    renderBrowserTabs();
    if (sitePage.hidden || details?.tabId !== activeSiteTabId) return;
    desktop.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, activeSiteTabId).catch(() => {});
    updateSitePlaceholder(tab);
  });
  desktop?.onSiteLoaded((details) => {
    const tab = browserTabs.find((item) => item.id === details?.tabId);
    if (!tab) return;
    tab.loading = false;
    tab.loadError = '';
    if (details?.url) tab.url = details.url;
    renderBrowserTabs();
    if (sitePage.hidden || details?.tabId !== activeSiteTabId) return;
    updateSitePlaceholder(tab);
    updateNavigationButtons();
  });
  desktop?.onSiteTitle((details) => {
    const tab = browserTabs.find((item) => item.id === details?.tabId);
    if (!tab) return;
    if (details.title) tab.title = details.title;
    if (details.url) tab.url = details.url;
    if (details.tabId === activeSiteTabId) { siteCurrentUrl = details.url || tab.url; updateAddress(siteCurrentUrl, false); updateSiteBookmarkButton(); updateSiteLinkSwiftButton(); }
    renderBookmarkCurrentTitle(details.url, details.title);
    renderBrowserTabs();
  });
  desktop?.onSiteBlocked((details) => {
    const tab = browserTabs.find((item) => item.id === details?.tabId);
    if (tab && details.url) tab.url = details.url;
    if (sitePage.hidden || details?.tabId !== activeSiteTabId) return;
    desktop.setWebsiteBounds({ x: 0, y: 0, width: 0, height: 0 }, activeSiteTabId).catch(() => {});
    sitePlaceholder.hidden = false; $('#sitePlaceholderTitle').textContent = '站点地址未通过校验'; $('#sitePlaceholderText').textContent = '为保护账号与本机环境，这次页面跳转已拦截。';
  });
  desktop?.onSiteNavigationRequested((request) => {
    if (!sitePage.hidden && request?.tabId === activeSiteTabId && request?.url) showSiteWarning(request.url);
  });
  desktop?.onSiteNavigated((details) => {
    const tab = browserTabs.find((item) => item.id === details?.tabId);
    if (!tab || typeof details?.url !== 'string') return;
    tab.url = details.url;
    tab.canGoBack = details.canGoBack === true;
    tab.canGoForward = details.canGoForward === true;
    if (details.tabId === activeSiteTabId) {
      siteCurrentUrl = details.url;
      updateAddress(details.url, false);
      updateSiteBookmarkButton();
      updateSiteLinkSwiftButton();
      updateNavigationButtons();
    }
    renderBrowserTabs();
  });
  desktop?.onLinkSwiftAuthFailed(() => toast('百度授权页暂时无法载入 LinkSwift 助手，请重新打开分享页后再试。'));
  desktop?.onDownloadBlocked(() => toast('网页下载已被拦截。可在设置中重新开启。', 'warning'));
  desktop?.onDownloadFolderMissing(() => toast('下载文件夹不可用，请在设置中重新选择。', 'error'));
  desktop?.onDownloadUpdate((details) => { updateDownloadIndicator(details); if (!$('#downloadsOverlay').hidden) desktop.listDownloads().then(renderDownloads).catch(() => {}); });
  desktop?.onShowHome(() => {
    document.documentElement.dataset.effectsPaused = 'false';
    credentialsOverlay.hidden = true;
    showScene();
  });
  desktop?.onWindowState((maximized) => {
    setMaximizedButton($('#maximizeButton'), maximized);
  });
  desktop?.isMaximized().then((maximized) => setMaximizedButton($('#maximizeButton'), maximized)).catch(() => {});
  $('.topbar')?.addEventListener('dblclick', (event) => {
    if (event.target.closest('button, a, input, .browser-tab, .window-actions')) return;
    desktop?.maximize().then((maximized) => setMaximizedButton($('#maximizeButton'), maximized)).catch(() => {});
  });
  $('#sitePlaceholder').hidden = false;
  showPage('none');
  renderFeatures();
  updateFeatureCounts();
  renderHeroHighlights();
  let savedState = {};
  try {
    savedState = await desktop?.getState() || {};
    if (savedState.preferences) state.preferences = { ...state.preferences, ...savedState.preferences };
  } catch { /* the UI can still start with its default dark palette */ }
  applyTheme(state.preferences.theme);
  updateInstallationSummary();
  try {
    const profile = await desktop.resumeAccount();
    if (profile) {
      enterHome({ ...savedState, ...profile, preferences: savedState.preferences });
      return;
    }
  } catch (cause) {
    setAuthMode('login');
    setAuthMessage(cause?.message || '暂时无法连接账号服务。请检查网络后重试。');
    return;
  }
  authScreen.hidden = false;
  setAuthMode('login');
}

function goBack() {
  if ($('#allTabsDialog').open) { closeAllTabs(); return; }
  if (!$('#downloadsOverlay').hidden) { closeDownloadsDialog(); return; }
  if (!credentialsOverlay.hidden) { $('#credentialDoneButton').click(); return; }
  if (!authScreen.hidden) return;
  if (!sitePage.hidden) { closeSiteAndHome(); return; }
  if (!detailPage.hidden) { goCollection(); return; }
  $('#accountPopover').hidden = true;
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') goBack();
});
if (reduceMotion.matches) document.documentElement.classList.add('reduced-motion');
boot().catch((cause) => {
  authScreen.hidden = false;
  setAuthMessage(cause?.message || '页面初始化遇到问题，请重启应用后重试。');
});

function showProtocolWarning(url) {
  if (['file:', 'javascript:', 'data:', 'blob:', 'about:', 'vbscript:'].includes(new URL(url).protocol)) { toast('只支持 HTTP 或 HTTPS 网页及已开启的外部应用协议，不支持本地文件或脚本地址。', 'warning'); return; }
  if (!state.preferences.allowExternalProtocols) { toast('外部应用跳转已关闭，可在设置中开启“允许任意外部应用协议”。', 'warning'); scheduleSiteBounds(); return; }
  pendingSiteUrl = url;
  siteWarningOverlay.dataset.kind = 'external-protocol';
  $('#siteWarningTitle').textContent = '打开外部应用？';
  $('#siteWarningText').textContent = '此链接将交给电脑上对应的应用处理。地址可能包含导入资料或密钥，请确认来源可信。';
  $('#siteWarningUrl').textContent = url;
  $('#siteWarningOpen').textContent = '确认打开应用';
  siteWarningOverlay.hidden = false;
  scheduleSiteBounds();
  $('#siteWarningCancel').focus({ preventScroll: true });
}
function bindInventoryControls(surface) {
  const nodes = new Map([...surface.querySelectorAll('[id]'), ...detailPage.querySelectorAll('[id]')].map(node => ['#' + node.id, node]));
  const $ = selector => nodes.get(selector) || surface.querySelector(selector);
  const field = () => $('#inventoryDirectory');
  const status = () => $('#inventoryStatus');
  let installing = false, inventoryPresent = false;
  const refresh = async () => {
    if (!field()?.value) { if (status()) status().textContent = '请选择 CS2 游戏目录。'; return; }
    const result = await desktop.getCs2Status(field().value);
    if (!status()) return;
    inventoryPresent = Boolean(result.inventory);
    status().textContent = '饰品工坊：' + (result.inventory ? '已安装 ' + (result.inventoryVersion || '（版本未知，可重新安装）') + (result.inventoryVersion && result.inventoryVersion !== '3.8.2' ? '（可更新）' : '') : '未安装') + ' · 人机增强：' + (result.bots ? '已安装' : '未安装') + ' · Demo 重玩：' + (result.demo ? '已安装' : '未安装');
    if ($('#inventoryLaunch')) $('#inventoryLaunch').disabled = installing || !result.inventory;
    for (const [key, present] of [['cs2-demo', result.demo], ['cs2-inventory', result.inventory], ['cs2-bots', result.bots]]) present ? state.installed.add(key) : state.installed.delete(key);
    $('#detailStatus').textContent = result.inventory ? '已安装' : '可安装';
    $('#detailStatus').classList.toggle('is-installed', Boolean(result.inventory));
    $('#detailState').textContent = result.inventory ? '已安装' : '可安装';
    updateInstallationSummary();
    await desktop.saveState({ installedFeatures: [...state.installed] });
  };
  void desktop.findCs2Directory().then(value => { if (value && field() && !field().dataset.chosen && !field().value) field().value = value; return refresh(); }).catch(cause => { if (status()) status().textContent = cause.message; });
  $('#inventoryRuntimeDownload').onclick = () => desktop.downloadResource('cs2-runtime').catch(cause => toast(cause.message, 'error'));
  $('#inventoryChoose').addEventListener('click', async () => {
    try { const value = await desktop.chooseCs2Directory(); if (value && field()) { field().dataset.chosen = 'true'; field().value = value; await refresh(); } } catch (cause) { toast(cause.message, 'error'); }
  });
  $('#inventoryLaunch').addEventListener('click', () => desktop.launchInventoryGame().catch(cause => toast(cause.message, 'error')));
  $('#inventoryCopy').addEventListener('click', () => desktop.copyText('exec rain-alley-inventory.cfg').then(() => toast('已复制，请在本机地图控制台执行，再使用 !ws。')).catch(cause => toast(cause.message, 'error')));
  $('#inventoryWebsite').addEventListener('click', () => navigateAddress('https://inventory.cstrike.app/').catch(cause => toast(cause.message, 'error')));
  $('#inventoryFolder').addEventListener('click', () => desktop.openInventoryFolder(field()?.value).catch(cause => toast(cause.message, 'error')));
  $('#inventoryRefresh').onclick = () => refresh().catch(cause=>toast(cause.message,'error'));
  for (const [id,command] of [['inventoryCopyRefresh','!ws'],['inventoryCopySpray','!spray'],['inventoryCopyPlugins','css_plugins list']]) $('#' + id).onclick = () => desktop.copyText(command).then(()=>toast('已复制：' + command + (command.startsWith('!') ? '，请在游戏聊天中发送。' : '，请在本机服务器控制台执行。'))).catch(cause=>toast(cause.message,'error'));
  const busy = value => { installing = value; const controls = surface.querySelector('.inventory-controls'); controls.setAttribute('aria-busy',String(value)); for (const button of controls.querySelectorAll('button')) button.disabled = value; $('#inventoryLaunch').disabled = value || !inventoryPresent; };
  $('#inventoryInstall').addEventListener('click', async () => {
    const directory = field()?.value;
    if (!directory) { toast('请先选择 CS2 游戏目录。', 'warning'); return; }
    busy(true);
    try {
      const cleanOtherPlugins = await cs2InstallChoice('清理其他 CS2 插件？', '安装饰品工坊会清理其他插件，保留雨巷来信的人机增强、Demo 重玩与共享运行库。选择“否”会取消安装。请先关闭 CS2 和 Panel。', [{ label: '否，取消安装', value: false }, { label: '是，继续安装', value: true, primary: true }]);
      if (!cleanOtherPlugins) return;
      const keepBackup = await cs2InstallChoice('保留文件备份？', '备份保存在所选游戏目录下。即使不保留备份，安装失败时也会尝试恢复原文件。', [{ label: '取消安装', value: null }, { label: '不保留备份', value: false }, { label: '保留备份', value: true, primary: true }]);
      if (keepBackup === null) return;
      if (status()) status().textContent = '正在校验资源、准备运行库并安装，请稍候…';
      const result = await desktop.installInventory(directory, { cleanOtherPlugins, keepBackup });
      if (result.cancelled) return;
      await refresh();
      const message = '饰品工坊已安装。进入本机地图后先执行 exec rain-alley-inventory.cfg，再在聊天中输入 !ws。' + (result.backup ? '备份：' + result.backup : '') + (result.cleanupPending?.length ? '部分临时文件待系统释放后清理。' : '');
      if (status()) status().textContent += '。' + message;
      toast(message, 'success', 7000);
    } catch (cause) { if (status()) status().textContent = cause.message; toast(cause.message, 'error', 7000); }
    finally { busy(false); }
  });
  $('#inventoryUninstall').addEventListener('click', async () => {
    const directory = field()?.value;
    if (!directory) { toast('请先选择 CS2 游戏目录。', 'warning'); return; }
    busy(true);
    try {
      const keepConfig = await cs2InstallChoice('保留饰品工坊配置？', '库存 JSON 与自行添加的文件始终保留。共享运行库和人机增强不会移除。', [{ label: '取消卸载', value: null }, { label: '移除工坊配置', value: false }, { label: '保留配置', value: true, primary: true }]);
      if (keepConfig === null) return;
      const plan = await desktop.inspectInventoryUninstall(directory, keepConfig);
      if (!plan.files.length) { toast('此目录没有可卸载的工坊文件。'); return; }
      const confirmed = await cs2InstallChoice('确认卸载饰品工坊？', '将移走 ' + plan.files.length + ' 个文件；其中 ' + plan.changed + ' 个与官方包不同。所有移除文件都会保存到恢复备份。人机增强与共享运行库继续保留。', [{ label: '取消卸载', value: false }, { label: '确认卸载', value: true, danger: true }]);
      if (!confirmed) return;
      const result = await desktop.uninstallInventory(directory, { keepConfig, confirmed, fingerprint: plan.fingerprint });
      await refresh();
      if (status()) status().textContent += '。恢复备份：' + result.backup;
      toast('饰品工坊已卸载。恢复备份：' + result.backup, 'success', 7000);
    } catch (cause) { toast(cause.message, 'error', 7000); }
    finally { busy(false); }
  });
}
new MutationObserver(scheduleSiteBounds).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
