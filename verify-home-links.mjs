import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tmpDir = path.resolve(__dirname, '.temp_chrome_profile_verify');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const p = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${tmpDir}`,
  '--remote-debugging-port=9222',
  '--window-size=1280,1000',
  'http://localhost:5173/'
]);

function sendCdp(ws, method, params = {}) {
  const id = Math.floor(Math.random() * 1000000);
  return new Promise((resolve) => {
    const handler = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === id) {
        ws.removeEventListener('message', handler);
        resolve(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

setTimeout(async () => {
  try {
    const res = await fetch('http://localhost:9222/json');
    const tabs = await res.json();
    const tab = tabs.find(t => t.url.includes('localhost:5173'));
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r));

    await sendCdp(ws, 'Runtime.enable');
    await sendCdp(ws, 'Page.enable');

    // Wait 3s
    await new Promise(r => setTimeout(r, 3000));

    // Scroll to city cards section
    await sendCdp(ws, 'Runtime.evaluate', {
      expression: `window.scrollTo(0, 1050)`
    });
    await new Promise(r => setTimeout(r, 1000));

    const shot1 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
    if (shot1?.data) {
      fs.writeFileSync(path.resolve(__dirname, 'screenshots/home_city_cards.png'), Buffer.from(shot1.data, 'base64'));
      console.log('Saved screenshots/home_city_cards.png');
    }

    // Scroll to footer section
    await sendCdp(ws, 'Runtime.evaluate', {
      expression: `window.scrollTo(0, 2200)`
    });
    await new Promise(r => setTimeout(r, 1000));

    const shot2 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
    if (shot2?.data) {
      fs.writeFileSync(path.resolve(__dirname, 'screenshots/home_footer.png'), Buffer.from(shot2.data, 'base64'));
      console.log('Saved screenshots/home_footer.png');
    }

    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    p.kill();
  }
}, 2000);
