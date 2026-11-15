// Injected entry point for "Trello Modded". Runs before Trello's own main process code.
// Loads user CSS/JS from <userData>/mods/ into every trello.com page.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

// Separate profile so this copy never collides with the App Store build.
app.setPath('userData', path.join(app.getPath('appData'), 'Trello Modded'));
const modsDir = path.join(app.getPath('userData'), 'mods');

if (process.env.TRELLO_MODS_DEBUG_PORT) {
  app.commandLine.appendSwitch('remote-debugging-port', process.env.TRELLO_MODS_DEBUG_PORT);
}

const read = (name) => {
  try {
    return fs.readFileSync(path.join(modsDir, name), 'utf8');
  } catch {
    return '';
  }
};

app.on('web-contents-created', (_event, wc) => {
  wc.on('dom-ready', () => {
    let host = '';
    try {
      host = new URL(wc.getURL()).hostname;
    } catch {}
    if (host !== 'trello.com' && !host.endsWith('.trello.com')) return;
    const css = read('style.css');
    const js = read('script.js');
    if (css) wc.insertCSS(css).catch(() => {});
    if (js) wc.executeJavaScript(`(()=>{try{${js}\n}catch(e){console.error('[trello-mods]',e)}})()`).catch(() => {});
  });
});

require('./.webpack/main');
