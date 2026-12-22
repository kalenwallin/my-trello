// Trello mods: runs on every trello.com page load. Edit freely, then press Cmd+R in the app.
// Menu items to remove from the list actions ("...") menu, matched by their visible label.
const HIDE_LIST_ACTIONS = ['Pin list', 'Unpin list', 'Add card', 'Sort by', 'Watch', 'Unwatch'];

const hideListActions = () => {
  for (const popover of document.querySelectorAll('[data-testid="list-actions-popover"]')) {
    for (const el of popover.querySelectorAll('button, a, [role="menuitem"]')) {
      if (!HIDE_LIST_ACTIONS.includes(el.textContent.trim())) continue;
      (el.closest('li') || el).style.display = 'none';
    }
  }
};

// The card detail Members shortcut has no identifying attribute, so match its visible label.
const hideCardDetailMembers = () => {
  const actions = document.querySelector(
    '[data-testid="card-back-name"][role="dialog"] main ul:has(> li > button[aria-label="Add to card"])',
  );
  if (!actions) return;

  for (const button of actions.querySelectorAll(':scope > li button')) {
    if (button.textContent.trim() !== 'Members') continue;
    const item = button.closest('li');
    if (item.style.display !== 'none') item.style.display = 'none';
  }
};

const COPY_LINK_ICON =
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M6.5 9.5l3-3M7.25 4.5l1.5-1.5a3 3 0 0 1 4.25 4.25l-1.5 1.5M8.75 11.5L7.25 13A3 3 0 0 1 3 8.75l1.5-1.5"/>';
const COPIED_ICON =
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M3 8.5l3.5 3.5L13 4.5"/>';

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The async clipboard API can be refused, so fall back to a synthetic copy event.
    const onCopy = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.clipboardData.setData('text/plain', text);
    };
    window.addEventListener('copy', onCopy, true);
    const copied = document.execCommand('copy');
    window.removeEventListener('copy', onCopy, true);
    return copied;
  }
};

// Add a copy link button to the left of the cover button in the card detail toolbar. Cloning the
// close button's item picks up Trello's own (hashed) toolbar button styles.
const addCopyLinkButton = () => {
  const header = document.querySelector('[data-testid="card-back-name"][role="dialog"] header');
  const next = (
    header?.querySelector('[data-testid="card-back-cover-button"]') ||
    header?.querySelector('[data-testid="card-back-actions-button"]')
  )?.closest('li');
  if (!next) return;

  const existing = header.querySelector('.mods-copy-link');
  if (existing) {
    // Trello can render the cover button after ours, so keep the order right.
    if (existing.nextElementSibling !== next) next.before(existing);
    return;
  }

  const template = header.querySelector('button[aria-label="Close dialog"]')?.closest('li');
  if (!template) return;
  const item = template.cloneNode(true);
  item.classList.add('mods-copy-link');
  const button = item.querySelector('button');
  const svg = item.querySelector('svg');
  const show = (icon, label) => {
    svg.innerHTML = icon;
    button.title = label;
    button.setAttribute('aria-label', label);
  };
  show(COPY_LINK_ICON, 'Copy link');

  let reset;
  button.addEventListener('click', async () => {
    // Drop the title slug to match the short link in Trello's Share menu.
    const path = location.pathname.match(/^\/c\/[^/]+/)?.[0];
    if (!path || !(await copyText(location.origin + path))) return;
    show(COPIED_ICON, 'Link copied');
    clearTimeout(reset);
    reset = setTimeout(() => show(COPY_LINK_ICON, 'Copy link'), 1500);
  });
  next.before(item);
};

// Inbox and Planner are hidden in style.css. If Trello still has one open (saved state, keyboard
// shortcut), toggle it closed so the board gets the full width and Trello's own state agrees.
const closeInboxAndPlanner = () => {
  for (const id of ['panel-nav-inbox-button', 'panel-nav-planner-button']) {
    document.querySelector(`[data-testid="${id}"][aria-checked="true"]`)?.click();
  }
};

// style.css pins the board header's two halves (name, actions) over the title bar. Measure them so
// the title bar can leave room, and give them the title bar's colors instead of the board's.
const syncTitleBar = () => {
  const header = document.querySelector('#header');
  if (!header) return;
  const halves = [...document.querySelectorAll('.js-board-header > div > span')];
  const name = halves.find((el) => el.querySelector('[data-testid="board-name-container"]'));
  const actions = halves.find((el) => el !== name);
  const width = (el) => (el ? Math.ceil(el.getBoundingClientRect().width) : 0);
  const space = (el) => (width(el) ? `${width(el) + 4}px` : '0px');
  const rect = (el) => el?.getBoundingClientRect();
  const vars = {
    '--mods-name-left': `${Math.round(rect(header.children[1])?.left ?? 122)}px`,
    '--mods-name-space': space(name),
    '--mods-actions-right': `${Math.round(window.innerWidth - (rect(header.lastElementChild)?.left ?? window.innerWidth) + 4)}px`,
    '--mods-actions-space': space(actions),
  };
  const root = document.documentElement.style;
  for (const [key, value] of Object.entries(vars)) {
    if (root.getPropertyValue(key) !== value) root.setProperty(key, value);
  }
  // Trello derives this palette from the selected board background (including photos).
  const board = document.querySelector('#trello-board-root');
  const palette = document.querySelector('.board-wrapper');
  const surface = document.querySelector('#surface');
  if (!board || !palette || !surface) {
    document.documentElement.removeAttribute('data-mods-board-theme');
    return;
  }
  document.documentElement.setAttribute('data-mods-board-theme', 'true');
  const background = getComputedStyle(board);
  const set = (el, key, value) => {
    if (el.style.getPropertyValue(key) !== value) el.style.setProperty(key, value);
  };
  set(surface, '--mods-board-image', background.backgroundImage);
  set(surface, '--mods-board-color', background.backgroundColor);
  const colors = getComputedStyle(palette);
  for (const el of [header, ...halves, document.getElementById('mods-close-button')].filter(Boolean)) {
    for (const prop of palette.style) {
      if (prop.startsWith('--dynamic-')) set(el, prop, colors.getPropertyValue(prop));
    }
  }
};

// The native window controls are hidden by mods-loader.js. This single button quits the app instead;
// the loader watches the console for this message.
const addCloseButton = () => {
  if (!document.body || document.getElementById('mods-close-button')) return;
  const button = document.createElement('button');
  button.id = 'mods-close-button';
  button.type = 'button';
  button.title = 'Quit Trello';
  button.setAttribute('aria-label', 'Quit Trello');
  button.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 3.5l9 9m0-9l-9 9"/></svg>';
  button.addEventListener('click', () => console.log('[trello-mods] quit'));
  document.body.append(button);
};

let syncQueued = false;
const runMods = () => {
  hideListActions();
  hideCardDetailMembers();
  addCopyLinkButton();
  closeInboxAndPlanner();
  addCloseButton();
  if (syncQueued) return;
  syncQueued = true;
  requestAnimationFrame(() => {
    syncQueued = false;
    syncTitleBar();
  });
};

if (!window.__trelloMods) {
  window.__trelloMods = true;
  new MutationObserver(runMods).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-checked', 'style', 'class'],
  });
  window.addEventListener('resize', runMods);
}
runMods();
