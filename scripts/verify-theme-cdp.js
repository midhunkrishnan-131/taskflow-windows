const WebSocket = require('ws');
const fs = require('fs');
const http = require('http');
const path = require('path');

const OUT = path.join(__dirname, '..', 'dist');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

function getTargets() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json', (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

(async () => {
  const targets = await getTargets();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });

  await new Promise((r, j) => {
    ws.on('open', r);
    ws.on('error', j);
  });

  await send('Runtime.enable');
  await send('Page.enable');

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
    return res.result.value;
  }

  async function shot(name) {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(s.data, 'base64'));
    console.log('Saved', file);
  }

  const theme = await evaluate(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const sidebar = document.getElementById('sidebar');
    const modal = document.querySelector('#task-modal > div');
    const toast = document.getElementById('toast');
    const whites = [];
    document.querySelectorAll('*').forEach(el => {
      const s = getComputedStyle(el);
      const bg = s.backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') return;
      const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
      if (!m) return;
      const r = +m[1], g = +m[2], b = +m[3];
      if (r > 240 && g > 240 && b > 240) {
        whites.push(el.id || (el.className && el.className.toString && el.className.toString().slice(0, 60)) || el.tagName);
      }
    });
    let stateTheme = null;
    try { stateTheme = JSON.parse(localStorage.getItem('taskflow_state_v1') || '{}').theme; } catch (e) {}
    return {
      htmlDark: document.documentElement.classList.contains('dark'),
      themeVarBg: cs.getPropertyValue('--tf-bg').trim(),
      themeVarSurface: cs.getPropertyValue('--tf-surface').trim(),
      themeVarAccent: cs.getPropertyValue('--tf-accent').trim(),
      bodyBg: body.backgroundColor,
      bodyColor: body.color,
      sidebarBg: sidebar ? getComputedStyle(sidebar).backgroundColor : null,
      modalBg: modal ? getComputedStyle(modal).backgroundColor : null,
      toastBg: toast ? getComputedStyle(toast).backgroundColor : null,
      stateTheme,
      nearWhiteCount: whites.length,
      nearWhiteSample: whites.slice(0, 15)
    };
  })()`);
  console.log('THEME_CHECK', JSON.stringify(theme, null, 2));
  await shot('theme-verify-all.png');

  await evaluate(`document.querySelector('[data-action="edit"]')?.dispatchEvent(new MouseEvent('click', {bubbles:true})); true`);
  await sleep(450);
  const modalCheck = await evaluate(`(() => {
    const modal = document.getElementById('task-modal');
    const panel = modal && modal.querySelector('div');
    return {
      visible: !!(modal && !modal.classList.contains('hidden')),
      panelBg: panel ? getComputedStyle(panel).backgroundColor : null
    };
  })()`);
  console.log('MODAL_CHECK', JSON.stringify(modalCheck, null, 2));
  await shot('theme-verify-modal.png');

  await evaluate(`document.getElementById('btn-close-modal')?.click(); document.getElementById('btn-layout-board')?.click(); true`);
  await sleep(450);
  await shot('theme-verify-board.png');

  await evaluate(`document.querySelector('[data-view="expenses"]')?.click(); true`);
  await sleep(700);
  const expCheck = await evaluate(`(() => {
    const v = document.getElementById('expenses-view');
    const card = document.querySelector('.ex-card');
    return {
      hidden: v.classList.contains('hidden'),
      bg: getComputedStyle(v).backgroundColor,
      card: card ? getComputedStyle(card).backgroundColor : null
    };
  })()`);
  console.log('EXPENSES_CHECK', JSON.stringify(expCheck, null, 2));
  await shot('theme-verify-expenses.png');

  await evaluate(`document.querySelector('[data-view="all"]')?.click(); document.getElementById('btn-new-project')?.click(); true`);
  await sleep(450);
  const projCheck = await evaluate(`(() => {
    const m = document.getElementById('project-modal');
    const form = document.getElementById('project-form');
    return {
      visible: !!(m && !m.classList.contains('hidden')),
      formBg: form ? getComputedStyle(form).backgroundColor : null
    };
  })()`);
  console.log('PROJECT_CHECK', JSON.stringify(projCheck, null, 2));
  await shot('theme-verify-project.png');

  ws.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
