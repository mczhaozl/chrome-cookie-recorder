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
 *   timestamp: "2026-01-20T02:43:33.909Z",
 *   url: "https://example.com/api/endpoint",
 *   cookies: { GID: "xxx", SESSION: "yyy", ... },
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
const OUTPUT_FILE = path.join(__dirname, 'recorded-cookies.txt');

// Cache to avoid duplicates
let lastCookieString = '';

// Ensure output directory exists
const outputDir = path.dirname(OUTPUT_FILE);
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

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
          url,
          cookieCount: Object.keys(cookies).length,
          config
        });

        // Format as cookie string (key=value; key=value; ...)
        const cookieString = Object.entries(cookies)
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');

        // Check if same as last saved
        if (cookieString === lastCookieString) {
          console.log(`[${new Date().toISOString()}] Cookies unchanged, skipping`);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, skipped: true }));
          return;
        }

        // Update cache
        lastCookieString = cookieString;

        // Overwrite file (not append)
        fs.writeFileSync(OUTPUT_FILE, cookieString + '\n');

        console.log(`[${new Date().toISOString()}] Cookies saved (${Object.keys(cookies).length} cookies)`);

        // You can add custom logic here based on config
        // Example: send to different endpoints, save to database, etc.
        // if (config.targetUrl.includes('example.com')) {
        //   // Custom logic for example.com
        // }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: true, 
          file: OUTPUT_FILE,
          cookieCount: Object.keys(cookies).length
        }));
      } catch (error) {
        console.error('Error saving cookies:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: error.message }));
      }
    });
  } else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', file: OUTPUT_FILE }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, 'localhost', () => {
  console.log(`Cookie Recorder Local Server running on http://localhost:${PORT}`);
  console.log(`Saving cookies to: ${OUTPUT_FILE}`);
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
