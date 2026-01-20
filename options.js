// Load saved configuration
async function loadConfig() {
  const result = await chrome.storage.local.get('config');
  const config = result.config || {};
  
  document.getElementById('target-url').value = config.targetUrl || '';
  document.getElementById('target-api').value = config.targetApi || '';
  document.getElementById('target-cookie').value = config.targetCookie || '';
  document.getElementById('output-path').value = config.outputPath || '';
}

// Save configuration
async function saveConfig(e) {
  e.preventDefault();
  
  const config = {
    targetUrl: document.getElementById('target-url').value,
    targetApi: document.getElementById('target-api').value,
    targetCookie: document.getElementById('target-cookie').value,
    outputPath: document.getElementById('output-path').value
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
  document.getElementById('target-url').value = 'https://www.google.com/*';
  document.getElementById('target-api').value = 'https://www.google.com/api/*';
  document.getElementById('target-cookie').value = 'SID';
  document.getElementById('output-path').value = 'recorded-cookies.txt';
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
