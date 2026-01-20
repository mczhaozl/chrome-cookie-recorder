// Default configuration
const DEFAULT_CONFIG = {
  targetUrl: 'https://www.google.com/*',
  targetApi: 'https://www.google.com/api/*',
  targetCookie: 'SID',
  outputPath: 'recorded-cookies.txt',
  serverUrl: 'http://localhost:3456/save-cookies'
};

// Load saved configuration
async function loadConfig() {
  const result = await chrome.storage.local.get('config');
  const config = result.config || {};
  
  document.getElementById('target-url').value = config.targetUrl || DEFAULT_CONFIG.targetUrl;
  document.getElementById('target-api').value = config.targetApi || DEFAULT_CONFIG.targetApi;
  document.getElementById('target-cookie').value = config.targetCookie || DEFAULT_CONFIG.targetCookie;
  document.getElementById('output-path').value = config.outputPath || DEFAULT_CONFIG.outputPath;
  document.getElementById('server-url').value = config.serverUrl || DEFAULT_CONFIG.serverUrl;
}

// Save configuration
async function saveConfig(e) {
  e.preventDefault();
  
  const config = {
    targetUrl: document.getElementById('target-url').value,
    targetApi: document.getElementById('target-api').value,
    targetCookie: document.getElementById('target-cookie').value,
    outputPath: document.getElementById('output-path').value,
    serverUrl: document.getElementById('server-url').value || 'http://localhost:3456/save-cookies'
  };
  
  try {
    await chrome.storage.local.set({ config });
    showStatus('Configuration saved successfully!', 'success');
  } catch (error) {
    showStatus('Error saving configuration: ' + error.message, 'error');
  }
}

// Reset to default
function resetConfig() {
  document.getElementById('target-url').value = DEFAULT_CONFIG.targetUrl;
  document.getElementById('target-api').value = DEFAULT_CONFIG.targetApi;
  document.getElementById('target-cookie').value = DEFAULT_CONFIG.targetCookie;
  document.getElementById('output-path').value = DEFAULT_CONFIG.outputPath;
  document.getElementById('server-url').value = DEFAULT_CONFIG.serverUrl;
}

// Show status message
function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
  
  setTimeout(() => {
    status.style.display = 'none';
  }, 3000);
}

// Event listeners
document.getElementById('config-form').addEventListener('submit', saveConfig);
document.getElementById('reset-btn').addEventListener('click', resetConfig);

// Load config on page load
loadConfig();
