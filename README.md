# my-trello

A modded copy of the Trello macOS app that loads custom CSS and JavaScript into every trello.com page.

## How it works

`patch-trello.sh` copies the App Store build from `/Applications/Trello.app`, adds `mods-loader.js` as the Electron entry point, disables the asar integrity check, and re-signs the copy ad hoc as `~/Applications/Trello Modded.app`, where Raycast and Spotlight can find it. The original app is never modified.

On each page load the loader injects `mods/style.css` and `mods/script.js`. The app reads them through a symlink at `~/Library/Application Support/Trello Modded/mods`.

## Usage

```sh
./patch-trello.sh          # build, or rebuild after a Trello update
open -a "Trello Modded"
```

Edit the files in `mods/`, then press Cmd+R in the app.

## Current mods

- Removes Change members and Mirror from the card right-click menu.
- Removes the Members and Power-ups buttons from the card detail modal.
- Moves Automations and Comments into the card detail action row as icon buttons.
- Adds a copy link button to the left of the cover button in the card detail toolbar.
- Hides Add card, Sort by, Pin/Unpin list, Watch/Unwatch, and the Automation section in the list actions menu.
- Removes Inbox and Planner: hides their bottom-nav toggles and panels, and closes either one if Trello opens it.
- Removes the Views switcher next to the board name.
- Removes the "Create from template" button in each list footer.
- Removes the bottom nav (Board / Switch boards) so lists run to the bottom of the window. Press `b` to switch boards.
- Shows the board background through the title bar and uses the board’s adaptive contrast palette for its controls and search field.
- Moves the board header row (board name, automation, filter, star, menu) into the title bar.
- Removes Share/member avatars, Power-Ups, Stickers, and Report abuse from the board overflow menu.
- Removes Create, Feedback, board member avatars, Power-Ups, Share, and Visibility from the header.
- Replaces the macOS window controls with a single × button that quits the app (needs a rebuild with `./patch-trello.sh`, since the loader hides the native controls).

## Notes

- Requires Trello from the Mac App Store and Node.js (for `npx`).
- The modded copy is unsandboxed, has its own profile, and does not auto-update.
- `TRELLO_MODS_DEBUG_PORT=9334` enables Chrome remote debugging on that port.

## License

[MIT](LICENSE). This covers the code in this repo, not Trello itself or its icon (`trello-icon.png`), which belong to Atlassian. This is an unofficial project, not affiliated with Atlassian.
