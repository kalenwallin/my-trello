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
