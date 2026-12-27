// Playwright till testerna. Dubbeltryck är avstängt som standard, för testerna trycker mycket snabbare än en människa när de roterar bitar.
const pw = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const av = () => { if (localStorage.getItem('pb-dubbeltryck') === null) localStorage.setItem('pb-dubbeltryck', '0'); };
exports.chromium = { async launch(...a) {
  const b = await pw.chromium.launch(...a);
  for (const namn of ['newContext', 'newPage']) { const ny = b[namn].bind(b); b[namn] = async (...q) => { const s = await ny(...q); await s.addInitScript(av); return s; }; }
  return b;
} };
