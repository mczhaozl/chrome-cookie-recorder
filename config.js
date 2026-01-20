// Default configuration for Cookie Recorder
const DEFAULT_CONFIG = {
  targetUrl: 'https://www.google.com/*',
  targetApi: 'https://www.google.com/api/*',
  targetCookie: 'SID',
  outputPath: 'recorded-cookies.txt',
  serverUrl: 'http://localhost:3456/save-cookies'
};

// Export for use in different contexts
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment (for local-server.js)
  module.exports = { DEFAULT_CONFIG };
}
