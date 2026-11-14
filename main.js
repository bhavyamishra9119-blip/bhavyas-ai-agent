/**
 * ══════════════════════════════════════════════════════════════════
 * RUNTIME: Electron Desktop Host & Local Bridge Server (main.js)
 * APPLICATION: Bhavya's AI Agent
 * 
 * ARCHITECTURE OVERVIEW:
 * Dual-role runtime operating both as an Electron desktop shell and
 * local bridge daemon:
 * 1. Local HTTP Web Server: Serves static assets on port 3000 with
 *    MIME handling and CORS headers.
 * 2. Bridge Security Daemon: Generates and persists a 128-bit cryptographic
 *    bridge token in `bridge_token.json` for authorized local tool execution.
 * 3. Reverse API Gateway: Proxies streaming requests to OpenAI, Anthropic,
 *    Groq, OpenRouter, DeepSeek, and Ollama to bypass browser CORS constraints.
 * 4. Electron Window Lifecycle: Spawns frameless desktop UI with GPU
 *    acceleration and system tray integration.
 * ══════════════════════════════════════════════════════════════════
 */

const { app, BrowserWindow } = require('electron');
const path = require('path');
const http = require('http');
const https = require('https');
const fs = require('fs');

const PORT = 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

/* ══════════════════════════════════════════════════════════════════
   SECTION 1: LOCAL EXECUTION BRIDGE AUTHENTICATION TOKEN
   Purpose: Verifies that only authorized browser tabs can issue local
   file access and CLI commands to the bridge daemon.
══════════════════════════════════════════════════════════════════ */
const tokenPath = path.join(__dirname, 'bridge_token.json');
let bridgeToken = '';
try {
  if (fs.existsSync(tokenPath)) {
    const data = JSON.parse(fs.readFileSync(tokenPath, 'utf8'));
    bridgeToken = data.token;
  }
} catch (err) {
  console.error('Error reading bridge_token.json:', err);
}

if (!bridgeToken) {
  const crypto = require('crypto');
  bridgeToken = crypto.randomBytes(16).toString('hex');
  try {
    fs.writeFileSync(tokenPath, JSON.stringify({ token: bridgeToken }), 'utf8');
  } catch (err) {
    console.error('Failed to save bridge_token.json:', err);
  }
}

// Helper to proxy API requests
function proxyApiRequest(req, res, targetHost, targetPathPrefix) {
  const targetPath = req.url.replace(/^\/api\/[a-zA-Z0-9_-]+/, '') || '/';
  const fullPath = targetPathPrefix + targetPath;

  const headers = { ...req.headers };
  delete headers['host'];
  delete headers['connection'];

  let body = [];
  req.on('data', chunk => {
    body.push(chunk);
  });

  req.on('end', () => {
    const bodyBuffer = Buffer.concat(body);

    const proxyReq = https.request({
      host: targetHost,
      path: fullPath,
      method: req.method,
      headers: headers
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error(`Proxy error targeting https://${targetHost}${fullPath}:`, err);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Proxy Error');
    });

    proxyReq.write(bodyBuffer);
    proxyReq.end();
  });
}

// Create local server for assets and bridge to bypass CORS issues cleanly
const server = http.createServer((req, res) => {
  // Set CORS Headers for all incoming requests (essential for Vercel cloud frontend to localhost connection)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-bridge-token');

  // Handle CORS Preflight request
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Handle Local Execution Bridge API Endpoints
  if (req.url.startsWith('/api/bridge/')) {
    const tokenHeader = req.headers['x-bridge-token'];
    if (tokenHeader !== bridgeToken) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized: Invalid Bridge Token' }));
      return;
    }

    if (req.url === '/api/bridge/status') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', nodeVersion: process.version }));
      return;
    }

    let body = [];
    req.on('data', chunk => {
      body.push(chunk);
    });
    req.on('end', () => {
      const bodyBuffer = Buffer.concat(body);
      let payload = {};
      try {
        if (bodyBuffer.length > 0) {
          payload = JSON.parse(bodyBuffer.toString('utf8'));
        }
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
        return;
      }

      if (req.url === '/api/bridge/execute') {
        const { command } = payload;
        if (!command) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Command missing' }));
          return;
        }

        const { exec } = require('child_process');
        exec(command, { cwd: __dirname }, (error, stdout, stderr) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: !error,
            stdout: stdout,
            stderr: stderr,
            error: error ? error.message : null
          }));
        });
        return;
      }

      if (req.url === '/api/bridge/write') {
        const { filePath, content } = payload;
        if (!filePath || content === undefined) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'filePath or content missing' }));
          return;
        }

        const targetPath = path.resolve(__dirname, filePath);
        if (!targetPath.startsWith(__dirname)) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Forbidden: Path must be inside project workspace' }));
          return;
        }

        const dir = path.dirname(targetPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFile(targetPath, content, 'utf8', (err) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, path: targetPath }));
          }
        });
        return;
      }

      if (req.url === '/api/bridge/read') {
        const { filePath } = payload;
        if (!filePath) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'filePath missing' }));
          return;
        }

        const targetPath = path.resolve(__dirname, filePath);
        if (!targetPath.startsWith(__dirname)) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Forbidden: Path must be inside project workspace' }));
          return;
        }

        fs.readFile(targetPath, 'utf8', (err, data) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, content: data }));
          }
        });
        return;
      }

      if (req.url === '/api/bridge/list') {
        const { dirPath } = payload;
        const targetPath = dirPath ? path.resolve(__dirname, dirPath) : __dirname;
        if (!targetPath.startsWith(__dirname)) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Forbidden: Path must be inside project workspace' }));
          return;
        }

        fs.readdir(targetPath, { withFileTypes: true }, (err, files) => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
          } else {
            const list = files.map(f => {
              try {
                return {
                  name: f.name,
                  isDirectory: f.isDirectory(),
                  size: f.isDirectory() ? 0 : fs.statSync(path.join(targetPath, f.name)).size
                };
              } catch (e) {
                return { name: f.name, isDirectory: f.isDirectory(), size: 0 };
              }
            });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, files: list }));
          }
        });
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found' }));
    });
    return;
  }

  // Handle Proxy API Endpoints
  const proxyTargets = {
    '/api/nvidia': { host: 'integrate.api.nvidia.com', pathPrefix: '/v1' },
    '/api/cohere': { host: 'api.cohere.com', pathPrefix: '' },
    '/api/sambanova': { host: 'api.sambanova.ai', pathPrefix: '' },
    '/api/huggingface': { host: 'router.huggingface.co', pathPrefix: '' },
    '/api/groq': { host: 'api.groq.com', pathPrefix: '' },
    '/api/mistral': { host: 'api.mistral.ai', pathPrefix: '' },
    '/api/zenmux': { host: 'zenmux.ai', pathPrefix: '' },
    '/api/openrouter': { host: 'openrouter.ai', pathPrefix: '' },
    '/api/anthropic': { host: 'api.anthropic.com', pathPrefix: '' },
    '/api/openai': { host: 'api.openai.com', pathPrefix: '/v1' }
  };

  const matchingProxyKey = Object.keys(proxyTargets).find(key => req.url.startsWith(key));
  if (matchingProxyKey) {
    const target = proxyTargets[matchingProxyKey];
    proxyApiRequest(req, res, target.host, target.pathPrefix);
    return;
  }

  // Handle API history endpoints for file-based chat saving
  if (req.url === '/api/history') {
    const historyFile = path.join(__dirname, 'chat_histories.json');
    if (req.method === 'GET') {
      fs.readFile(historyFile, 'utf8', (err, data) => {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
        if (err) {
          res.end('{}');
        } else {
          res.end(data || '{}');
        }
      });
      return;
    } else if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => {
        body += chunk;
      });
      req.on('end', () => {
        fs.writeFile(historyFile, body, 'utf8', (err) => {
          if (err) {
            console.error('Failed to write history file:', err);
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Failed to save chat history');
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
          }
        });
      });
      return;
    }
  }

  let safePath = req.url.split('?')[0];
  if (safePath === '/') {
    safePath = '/index.html';
  }

  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', (streamErr) => {
      console.error(streamErr);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    });
    stream.pipe(res);
  });
});

let webServer;

function createWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 850,
    title: "Bhavya's AI Agent",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Remove the native menu bar for premium app feel
  win.setMenuBarVisibility(false);

  // Direct to original production link (or local dev when specified)
  const targetURL = process.env.LOCAL_DEV ? `http://localhost:${PORT}` : 'https://bhavyas-ai-agent.vercel.app';
  win.loadURL(targetURL);
}

function rebuildDatabase() {
  try {
    const skillsDir = 'C:\\Users\\bhavy\\.gemini\\config\\skills';
    const portalDir = __dirname;

    if (!fs.existsSync(skillsDir)) {
      console.log(`Skills directory does not exist: ${skillsDir}`);
      return;
    }

    const folders = fs.readdirSync(skillsDir);
    const agents = [];

    folders.forEach(folder => {
      const folderPath = path.join(skillsDir, folder);
      if (!fs.statSync(folderPath).isDirectory()) return;
      
      const skillMdPath = path.join(folderPath, 'SKILL.md');
      if (!fs.existsSync(skillMdPath)) return;
      
      const content = fs.readFileSync(skillMdPath, 'utf8');
      
      const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!match) return;
      
      const yamlStr = match[1];
      const body = content.slice(match[0].length).trim();
      
      const getValue = (key) => {
        const keyMatch = yamlStr.match(new RegExp(`${key}:\\s*(.+)`));
        if (keyMatch) {
          return keyMatch[1].trim().replace(/^['"]|['"]$/g, '');
        }
        return null;
      };
      
      const name = getValue('name');
      const description = getValue('description');
      const colorVal = getValue('color') || 'blue';
      const emoji = getValue('emoji') || '🤖';
      const vibe = getValue('vibe') || 'AI Agent Specialist';
      
      const colorMap = {
        'blue': '#3b82f6',
        'purple': '#8b5cf6',
        'green': '#10b981',
        'orange': '#f59e0b',
        'red': '#ef4444',
        'pink': '#ec4899',
        'indigo': '#6366f1',
        'teal': '#14b8a6',
        'yellow': '#eab308'
      };
      const color = colorMap[colorVal.toLowerCase()] || colorVal;
      
      let rawCategory = 'General';
      const hyphenIdx = folder.indexOf('-');
      if (hyphenIdx !== -1) {
        rawCategory = folder.slice(0, hyphenIdx);
      } else {
        rawCategory = folder;
      }
      
      const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
      
      agents.push({
        id: folder,
        name: name,
        description: description,
        category: category,
        color: color,
        emoji: emoji,
        vibe: vibe,
        prompt: body
      });
    });

    fs.writeFileSync(path.join(portalDir, 'agents.json'), JSON.stringify(agents, null, 2), 'utf8');
    
    const metadata = agents.map(agent => {
      const { prompt, ...meta } = agent;
      return meta;
    });

    const prompts = {};
    agents.forEach(agent => {
      prompts[agent.id] = agent.prompt;
    });

    fs.writeFileSync(path.join(portalDir, 'agents_metadata.json'), JSON.stringify(metadata, null, 2), 'utf8');
    fs.writeFileSync(path.join(portalDir, 'agents_prompts.json'), JSON.stringify(prompts, null, 2), 'utf8');
    console.log('Database successfully compiled and optimized on startup!');
  } catch (err) {
    console.error('Error rebuilding database on startup:', err);
  }
}

function ensureOllamaRunning() {
  try {
    const { spawn } = require('child_process');
    const localAppData = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE, 'AppData', 'Local');
    const ollamaAppPath = path.join(localAppData, 'Programs', 'Ollama', 'ollama app.exe');

    if (fs.existsSync(ollamaAppPath)) {
      console.log('Ensuring Ollama is running...');
      const child = spawn(ollamaAppPath, [], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();
    }
  } catch (err) {
    console.error('Error starting Ollama:', err);
  }
}

app.whenReady().then(() => {
  ensureOllamaRunning();
  rebuildDatabase();
  webServer = server.listen(PORT, () => {
    console.log(`Server started in background on port ${PORT}`);
    console.log(`\n==================================================`);
    console.log(`🔑 Local Execution Bridge Token: ${bridgeToken}`);
    console.log(`==================================================\n`);
    createWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (webServer) {
    webServer.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
