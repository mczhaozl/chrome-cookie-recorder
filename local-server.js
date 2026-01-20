#!/usr/bin/env node

/**
 * Local server for Cookie Recorder extension
 * Receives cookie data from Chrome extension and saves to local file
 * 
 * Usage: node local-server.js [port]
 * Default port: 3456
 * 
 * Received data format:
 * {
 *   timestamp: 1737360213909,
 *   url: "https://example.com/api/endpoint",
 *   cookies: "GID=xxx; SESSION=yyy; ...",
 *   config: {
 *     targetUrl: "https://example.com/*",
 *     targetApi: "https://example.com/api/*",
 *     targetCookie: "GID",
 *     outputPath: "recorded-cookies.txt"
 *   }
 * }
 * 
 * You can customize the logic based on the config to:
 * - Save to different files based on targetUrl
 * - Send to different APIs based on targetApi
 * - Apply different processing based on targetCookie
 * - etc.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.argv[2] || 3456;

// Cache to avoid duplicates (keyed by file path)
const cookieCache = new Map();

const server = http.createServer((req, res) => {
  // Enable CORS for Chrome extension
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/save-cookies') {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { timestamp, url, cookies, config } = data;

        console.log(`[${new Date().toISOString()}] Received data:`, {
          timestamp,
          url,
          cookiesLength: cookies.length,
          config
        });

        // cookies is already a string
        const cookieString = cookies;

        // Determine output file path
        let outputPath = config.outputPath || 'recorded-cookies.txt';
        
        // If relative path, resolve relative to server directory
        if (!path.isAbsolute(outputPath)) {
          outputPath = path.join(__dirname, outputPath);
        }

        console.log(`[${new Date().toISOString()}] Output path:`, outputPath);

        // Check if parent directory exists
        const outputDir = path.dirname(outputPath);
        if (!fs.existsSync(outputDir)) {
          const error = `Output directory does not exist: ${outputDir}`;
          console.error(`[${new Date().toISOString()}] ${error}`);
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            success: false, 
            error,
            hint: 'Please create the directory first or use an existing path'
          }));
          return;
        }

        // Check if same as last saved for this file
        const lastCookieString = cookieCache.get(outputPath);
        if (cookieString === lastCookieString) {
          console.log(`[${new Date().toISOString()}] Cookies unchanged, skipping`);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, skipped: true, file: outputPath }));
          return;
        }

        // Update cache
        cookieCache.set(outputPath, cookieString);

        // Overwrite file (not append)
        fs.writeFileSync(outputPath, cookieString + '\n');

        console.log(`[${new Date().toISOString()}] Cookies saved (length: ${cookieString.length})`);

        // You can add custom logic here based on config
        // Example: send to different endpoints, save to database, etc.
        // if (config.targetUrl.includes('example.com')) {
        //   // Custom logic for example.com
        // }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: true, 
          file: outputPath,
          cookiesLength: cookieString.length
        }));
      } catch (error) {
        console.error('Error saving cookies:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: error.message }));
      }
    });
  } else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      status: 'ok',
      cacheSize: cookieCache.size,
      cachedFiles: Array.from(cookieCache.keys())
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, 'localhost', () => {
  console.log(`Cookie Recorder Local Server running on http://localhost:${PORT}`);
  console.log(`Server directory: ${__dirname}`);
  console.log('Output path will be determined by config.outputPath');
  console.log('Press Ctrl+C to stop');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  server.close(() => {
    console.log('Server stopped');
    process.exit(0);
  });
});
