const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

function getTargets() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json', (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

(async () => {
  const page = (await getTargets()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  await send('Runtime.enable');
  await send('Page.enable');

  const open = await send('Runtime.evaluate', {
    expression: `(() => {
      document.querySelector('[data-view="all"]')?.click();
      const tasks = (JSON.parse(localStorage.getItem('taskflow_state_v1') || '{}').tasks || []);
      const id = tasks[0] && tasks[0].id;
      if (!id) return { ok: false, reason: 'no-tasks' };
      const btn = document.querySelector('[data-action="edit"][data-id="' + id + '"]');
      if (btn) btn.click();
      else {
        // fallback: dispatch via container handler
        const fake = document.createElement('button');
        fake.setAttribute('data-action', 'edit');
        fake.setAttribute('data-id', id);
        document.getElementById('task-container').appendChild(fake);
        fake.click();
        fake.remove();
      }
      const modal = document.getElementById('task-modal');
      return {
        ok: true,
        id,
        visible: modal && !modal.classList.contains('hidden'),
        panelBg: getComputedStyle(modal.querySelector('div')).backgroundColor,
        inputBg: getComputedStyle(document.getElementById('edit-title')).backgroundColor
      };
    })()`,
    returnByValue: true
  });
  console.log('OPEN', open.result.value);
  await new Promise((r) => setTimeout(r, 400));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, '..', 'dist', 'theme-verify-modal.png'), Buffer.from(shot.data, 'base64'));
  console.log('saved modal screenshot');
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
