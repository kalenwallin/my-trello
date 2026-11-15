// Trello mods: runs on every trello.com page load. Edit freely, then press Cmd+R in the app.
// Menu items to remove from the list actions ("...") menu, matched by their visible label.
const HIDE_LIST_ACTIONS = ['Pin list', 'Unpin list'];

const hideListActions = () => {
  for (const popover of document.querySelectorAll('[data-testid="list-actions-popover"]')) {
    for (const el of popover.querySelectorAll('button, a, [role="menuitem"]')) {
      if (!HIDE_LIST_ACTIONS.includes(el.textContent.trim())) continue;
      (el.closest('li') || el).style.display = 'none';
    }
  }
};

// Inbox and Planner are hidden in style.css. If Trello still has one open (saved state, keyboard
// shortcut), toggle it closed so the board gets the full width and Trello's own state agrees.
const closeInboxAndPlanner = () => {
  for (const id of ['panel-nav-inbox-button', 'panel-nav-planner-button']) {
    document.querySelector(`[data-testid="${id}"][aria-checked="true"]`)?.click();
  }
};

const runMods = () => {
  hideListActions();
  closeInboxAndPlanner();
};

if (!window.__trelloMods) {
  window.__trelloMods = true;
  new MutationObserver(runMods).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-checked'],
  });
}
runMods();
