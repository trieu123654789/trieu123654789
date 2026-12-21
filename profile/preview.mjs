import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.css': 'text/css; charset=utf-8',
};

async function buildHtml() {
  const config = JSON.parse(
    await fs.readFile(path.join(__dirname, 'config.json'), 'utf8')
  );
  const projects = config.projects || [];
  const links = (config.links || []).slice(0, 4);

  const renderColumn = (mode) => {
    const projectPairs = [];
    for (let i = 0; i < projects.length; i += 2) {
      const pair = projects
        .slice(i, i + 2)
        .map((p, off) => {
          const img = `<img src="/profile/cards/project-${i + off}-${mode}.svg" alt="${p.name}" style="width:49%">`;
          return p.url
            ? `<a href="${p.url}" target="_blank" rel="noreferrer">${img}</a>`
            : img;
        })
        .join(' ');
      projectPairs.push(`<p class="row">${pair}</p>`);
    }

    const linkRow = links
      .map(
        (l, i) =>
          `<a href="${l.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/link-${i}-${mode}.svg" alt="${l.label}" style="width:23%"></a>`
      )
      .join(' ');

    return `
      <section class="gh-frame gh-${mode}">
        <div class="gh-bar">
          <span class="gh-repo">${config.username} / README.md</span>
          <span class="gh-pill">${mode === 'dark' ? 'Dark Mode' : 'Light Mode'} · 896px GitHub width</span>
        </div>
        <article class="gh-readme">
          <p class="row"><img src="/profile/cards/header-${mode}.svg" alt="Header" style="width:100%"></p>
          <p class="row"><img src="/profile/cards/about-${mode}.svg" alt="About" style="width:100%"></p>
          <p class="row"><img src="/profile/cards/stack-${mode}.svg" alt="Stack" style="width:100%"></p>
          <p class="row">
            <img src="/profile/cards/stats-${mode}.svg" alt="Stats" style="width:49%">
            <img src="/profile/cards/languages-${mode}.svg" alt="Languages" style="width:49%">
          </p>
          <p class="row"><img src="/profile/cards/streak-${mode}.svg" alt="Streak" style="width:100%"></p>
          <p class="row"><img src="/profile/cards/projects-heading-${mode}.svg" alt="Projects" style="width:100%"></p>
          ${projectPairs.join('\n          ')}
          <p class="row">${linkRow}</p>
          <p class="row"><img src="/profile/cards/footer-${mode}.svg" alt="Footer" style="width:100%"></p>
        </article>
      </section>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GitHub Profile README Preview — ${config.username}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #161b22;
      color: #e6edf3;
      padding: 20px;
    }
    .toolbar {
      max-width: 960px;
      margin: 0 auto 20px;
      display: flex;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 12px;
      padding: 12px 16px;
    }
    .toolbar h1 { font-size: 15px; margin: 0; font-weight: 600; }
    .btn-group { display: flex; gap: 8px; }
    button {
      background: #21262d;
      color: #c9d1d9;
      border: 1px solid #30363d;
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    button.active { background: #E1141A; color: #fff; border-color: #E1141A; }
    .stack { display: flex; flex-direction: column; gap: 32px; align-items: center; }
    .gh-frame {
      width: 100%;
      max-width: 960px;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #30363d;
    }
    .gh-light { background: #ffffff; color: #1f2328; border-color: #d0d7de; }
    .gh-dark  { background: #0d1117; color: #e6edf3; border-color: #30363d; }
    .gh-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 20px;
      font-size: 13px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      border-bottom: 1px solid inherit;
    }
    .gh-light .gh-bar { background: #f6f8fa; border-bottom: 1px solid #d0d7de; }
    .gh-dark  .gh-bar { background: #161b22; border-bottom: 1px solid #30363d; }
    .gh-pill { opacity: 0.75; font-size: 12px; }
    .gh-readme {
      width: 100%;
      max-width: 896px;
      margin: 0 auto;
      padding: 24px 0 28px;
    }
    .row {
      margin: 0 0 12px;
      text-align: center;
      display: flex;
      justify-content: space-between;
      align-items: stretch;
      gap: 0;
    }
    .row a { display: contents; }
    .row img { display: block; height: auto; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="toolbar">
    <h1>GitHub Profile Preview — ${config.username}</h1>
    <div class="btn-group">
      <button id="btn-both" class="active" onclick="setView('both')">Both (Light + Dark)</button>
      <button id="btn-light" onclick="setView('light')">Light Only</button>
      <button id="btn-dark" onclick="setView('dark')">Dark Only</button>
    </div>
  </div>
  <main class="stack">
    <div id="wrap-light" style="width:100%;display:flex;justify-content:center">${renderColumn('light')}</div>
    <div id="wrap-dark" style="width:100%;display:flex;justify-content:center">${renderColumn('dark')}</div>
  </main>
  <script>
    function setView(v) {
      document.getElementById('wrap-light').classList.toggle('hidden', v === 'dark');
      document.getElementById('wrap-dark').classList.toggle('hidden', v === 'light');
      ['both','light','dark'].forEach(k => {
        document.getElementById('btn-' + k).classList.toggle('active', k === v);
      });
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      const html = await buildHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(ROOT_DIR, safeRel);
    if (!filePath.startsWith(ROOT_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const content = await fs.readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
