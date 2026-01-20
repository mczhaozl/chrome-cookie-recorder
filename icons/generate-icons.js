const fs = require('fs');
const path = require('path');

// Create SVG icons
const createSVG = (size) => `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#0066cc" rx="${size * 0.15}"/>
  <circle cx="${size * 0.5}" cy="${size * 0.5}" r="${size * 0.35}" fill="#f4a460"/>
  <circle cx="${size * 0.35}" cy="${size * 0.4}" r="${size * 0.06}" fill="#8b4513"/>
  <circle cx="${size * 0.6}" cy="${size * 0.35}" r="${size * 0.05}" fill="#8b4513"/>
  <circle cx="${size * 0.55}" cy="${size * 0.55}" r="${size * 0.07}" fill="#8b4513"/>
  <circle cx="${size * 0.4}" cy="${size * 0.6}" r="${size * 0.05}" fill="#8b4513"/>
</svg>
`;

// Generate icons
const sizes = [16, 32, 48, 128];
sizes.forEach(size => {
  const svg = createSVG(size);
  fs.writeFileSync(path.join(__dirname, `icon${size}.svg`), svg);
  console.log(`Generated icon${size}.svg`);
});

console.log('\nSVG icons generated! To convert to PNG, you can:');
console.log('1. Use an online converter like https://cloudconvert.com/svg-to-png');
console.log('2. Or install sharp: npm install sharp');
console.log('3. Or use the SVG files directly (Chrome supports SVG icons)');
