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

- Hides "Pin list" / "Unpin list" in the list actions menu.
- Removes Inbox and Planner: hides their bottom-nav toggles and panels, and closes either one if Trello opens it.

## Notes

- Requires Trello from the Mac App Store and Node.js (for `npx`).
- The modded copy is unsandboxed, has its own profile, and does not auto-update.
- `TRELLO_MODS_DEBUG_PORT=9334` enables Chrome remote debugging on that port.
