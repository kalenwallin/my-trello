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

if (!window.__trelloMods) {
  window.__trelloMods = true;
  new MutationObserver(hideListActions).observe(document.documentElement, { childList: true, subtree: true });
}
hideListActions();
