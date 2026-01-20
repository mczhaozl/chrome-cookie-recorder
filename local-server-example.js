#!/usr/bin/env node

/**
 * Example: Custom local server with advanced features
 * 
 * This example shows how to extend the local server with custom logic:
 * - Save to different files based on domain
 * - Send cookies to external API
 * - Log to database
 * - Apply custom transformations
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.argv[2] || 3456;
const OUTPUT_DIR = path.join(__dirname, 'cookies');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Cache to avoid duplicates
const cookieCache = new Map();

const server = http.createServer((req, res) => {
  // Enable CORS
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

        console.log(`[${timestamp}] Processing cookies from: ${url}`);

        // Format cookie string
        const cookieString = Object.entries(cookies)
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');

        // Check cache
        const cacheKey = config.targetUrl;
        if (cookieCache.get(cacheKey) === cookieString) {
          console.log('Cookies unchanged, skipping');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, skipped: true }));
          return;
        }

        // Update cache
        cookieCache.set(cacheKey, cookieString);

        // Example 1: Save to different files based on domain
        const domain = new URL(url).hostname.replace(/\./g, '_');
        const outputFile = path.join(OUTPUT_DIR, `${domain}.txt`);
        fs.writeFileSync(outputFile, cookieString + '\n');
        console.log(`Saved to: ${outputFile}`);

        // Example 2: Save full data as JSON
        const jsonFile = path.join(OUTPUT_DIR, `${domain}.json`);
        fs.writeFileSync(jsonFile, JSON.stringify(data, null, 2));

        // Example 3: Send to external API (uncomment to use)
        // sendToExternalAPI(data);

        // Example 4: Log to database (uncomment to use)
        // saveToDatabase(data);

        // Example 5: Custom logic based on config
        if (config.targetCookie === 'GID') {
          console.log('Special handling for GID cookies');
          // Add your custom logic here
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: true, 
          files: [outputFile, jsonFile],
          cookieCount: Object.keys(cookies).length
        }));
      } catch (error) {
        console.error('Error:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: error.message }));
      }
    });
  } else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      status: 'ok', 
      outputDir: OUTPUT_DIR,
      cacheSize: cookieCache.size
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// Example: Send to external API
async function sendToExternalAPI(data) {
  try {
    // const response = await fetch('https://your-api.com/cookies', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(data)
    // });
    // console.log('Sent to external API:', response.status);
  } catch (error) {
    console.error('Failed to send to external API:', error);
  }
}

// Example: Save to database
function saveToDatabase(data) {
  // const db = require('./database');
  // db.insert('cookies', data);
  console.log('Would save to database:', data.url);
}

server.listen(PORT, 'localhost', () => {
  console.log(`Custom Cookie Recorder Server running on http://localhost:${PORT}`);
  console.log(`Saving cookies to: ${OUTPUT_DIR}`);
  console.log('Press Ctrl+C to stop');
});

process.on('SIGINT', () => {
  console.log('\nShutting down...');
  server.close(() => {
    console.log('Server stopped');
    process.exit(0);
  });
});
