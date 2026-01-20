// Load and display cached cookies
async function loadCache() {
  const response = await chrome.runtime.sendMessage({ action: 'getCache' });
  const cacheList = document.getElementById('cache-list');
  
  if (response.cache.length === 0) {
    cacheList.innerHTML = '<div class="empty-message">No cookies cached yet</div>';
    return;
  }
  
  cacheList.innerHTML = response.cache.map(item => `
    <div class="cache-item">
      <div class="cache-url">${item.url}</div>
      <div class="cache-cookies">${JSON.stringify(item.cookies, null, 2)}</div>
    </div>
  `).join('');
}

// Clear cache
document.getElementById('clear-cache').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'clearCache' });
  loadCache();
});

// Open options page
document.getElementById('open-options').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Load cache on popup open
loadCache();
