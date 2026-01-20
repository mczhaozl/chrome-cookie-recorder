// Cookie recorder background service
// Cache to store the last saved cookie string
let lastCookieString = '';

// Default configuration
const DEFAULT_CONFIG = {
  targetUrl: '',
  targetApi: '',
  targetCookie: '',
  outputPath: 'recorded-cookies.txt',
  serverUrl: 'http://localhost:3456/save-cookies'
};

console.log('[Cookie Recorder] Background service started');

// Load configuration from storage
async function loadConfig() {
  const result = await chrome.storage.local.get('config');
  const config = result.config || DEFAULT_CONFIG;
  console.log('[Cookie Recorder] Loaded config:', config);
  return config;
}

// Check if URL matches pattern (supports regex)
function matchesPattern(url, pattern) {
  if (!pattern) return false;
  try {
    // Convert wildcard pattern to regex
    const regexPattern = pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&') // Escape special chars except *
      .replace(/\*/g, '.*'); // Convert * to .*
    const regex = new RegExp('^' + regexPattern + '$');
    const matches = regex.test(url);
    console.log('[Cookie Recorder] Pattern match test:', {
      url,
      pattern,
      regexPattern,
      matches
    });
    return matches;
  } catch (e) {
    console.error('[Cookie Recorder] Pattern match error:', e);
    return url.includes(pattern);
  }
}

// Extract cookies with specific prefix
async function extractCookies(url, prefix) {
  if (!prefix) return {};
  
  try {
    const cookies = await chrome.cookies.getAll({ url });
    console.log('[Cookie Recorder] All cookies for URL:', cookies.map(c => c.name));
    
    // Check if any cookie starts with the prefix
    const hasMatchingCookie = cookies.some(cookie => cookie.name.startsWith(prefix));
    
    if (!hasMatchingCookie) {
      console.log('[Cookie Recorder] No cookie with prefix:', prefix);
      return {};
    }
    
    console.log('[Cookie Recorder] Found cookie with prefix, recording all cookies');
    
    // Return ALL cookies
    const result = {};
    for (const cookie of cookies) {
      result[cookie.name] = cookie.value;
    }
    
    return result;
  } catch (error) {
    console.error('[Cookie Recorder] Error extracting cookies:', error);
    return {};
  }
}

// Save cookies to file (via local server)
async function saveCookies(cookies, path, url) {
  try {
    const timestamp = Date.now(); // Unix timestamp in milliseconds
    const config = await loadConfig();
    
    // Convert cookies object to string format
    const cookieString = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    
    const data = {
      timestamp,
      url,
      cookies: cookieString, // Send as complete string
      config: {
        targetUrl: config.targetUrl,
        targetApi: config.targetApi,
        targetCookie: config.targetCookie,
        outputPath: config.outputPath
      }
    };
    
    console.log('[Cookie Recorder] Sending to local server:', data);
    
    // Try to send to local server
    try {
      const serverUrl = config.serverUrl || DEFAULT_CONFIG.serverUrl;
      console.log('[Cookie Recorder] Using server URL:', serverUrl);
      
      const response = await fetch(serverUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('[Cookie Recorder] ✅ Saved to local file:', result.file);
        return;
      } else {
        console.error('[Cookie Recorder] Server error:', result.error);
      }
    } catch (fetchError) {
      console.error('[Cookie Recorder] Local server not running:', fetchError.message);
      console.log('[Cookie Recorder] Falling back to download...');
      
      // Fallback: use download API
      const isTxt = path && path.endsWith('.txt');
      let content, mimeType;
      
      if (isTxt) {
        content = `Timestamp: ${timestamp}\nURL: ${url}\n\nCookies:\n${cookieString}`;
        mimeType = 'text/plain';
      } else {
        content = JSON.stringify(data, null, 2);
        mimeType = 'application/json';
      }
      
      const blob = new Blob([content], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      
      const filename = path || `cookies_${Date.now()}.json`;
      
      await chrome.downloads.download({
        url: blobUrl,
        filename: filename,
        saveAs: false,
        conflictAction: 'overwrite'
      });
      
      URL.revokeObjectURL(blobUrl);
      console.log('[Cookie Recorder] Downloaded as:', filename);
    }
  } catch (error) {
    console.error('[Cookie Recorder] Error saving cookies:', error);
  }
}

// Check if cookies have changed
function cookiesChanged(newCookieString) {
  if (!lastCookieString) return true;
  return lastCookieString !== newCookieString;
}

// Listen to web requests
chrome.webRequest.onCompleted.addListener(
  async (details) => {
    try {
      console.log('[Cookie Recorder] Request detected:', details.url);
      
      const config = await loadConfig();
      
      if (!config.targetApi || !config.targetUrl || !config.targetCookie) {
        console.log('[Cookie Recorder] Config incomplete, skipping');
        return;
      }
      
      // Check if request matches target API
      const apiMatches = matchesPattern(details.url, config.targetApi);
      console.log('[Cookie Recorder] API match:', apiMatches, 'Pattern:', config.targetApi);
      
      if (!apiMatches) {
        return;
      }
      
      console.log('[Cookie Recorder] API matched! Checking tab URL...');
      
      // Check if tab URL matches target URL
      if (details.tabId >= 0) {
        const tab = await chrome.tabs.get(details.tabId);
        console.log('[Cookie Recorder] Tab URL:', tab.url);
        
        const urlMatches = matchesPattern(tab.url, config.targetUrl);
        console.log('[Cookie Recorder] URL match:', urlMatches, 'Pattern:', config.targetUrl);
        
        if (!urlMatches) {
          return;
        }
        
        console.log('[Cookie Recorder] URL matched! Extracting cookies...');
        
        // Extract cookies with target prefix
        const cookies = await extractCookies(details.url, config.targetCookie);
        console.log('[Cookie Recorder] Extracted cookies:', cookies);
        
        if (Object.keys(cookies).length === 0) {
          console.log('[Cookie Recorder] No cookies with prefix:', config.targetCookie);
          return;
        }
        
        // Convert to cookie string
        const cookieString = Object.entries(cookies)
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');
        
        // Check if cookies changed
        const changed = cookiesChanged(cookieString);
        console.log('[Cookie Recorder] Cookies changed:', changed);
        
        if (changed) {
          // Update cache
          lastCookieString = cookieString;
          
          // Save to file
          await saveCookies(cookies, config.outputPath, details.url);
          
          console.log('[Cookie Recorder] ✅ Cookies recorded and saved!');
        } else {
          console.log('[Cookie Recorder] Cookies unchanged, skipping save');
        }
      }
    } catch (error) {
      console.error('[Cookie Recorder] Error:', error);
    }
  },
  { urls: ["<all_urls>"] }
);

// Handle messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getCache') {
    sendResponse({ 
      cache: lastCookieString ? [{ cookies: lastCookieString }] : []
    });
  } else if (request.action === 'clearCache') {
    lastCookieString = '';
    sendResponse({ success: true });
  }
  return true;
});
