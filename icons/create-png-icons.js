// Simple PNG icon generator using Canvas (requires canvas package)
// Run: npm install canvas
// Then: node cookie_plugin/icons/create-png-icons.js

const fs = require('fs');
const path = require('path');

try {
  const { createCanvas } = require('canvas');
  
  const sizes = [16, 32, 48, 128];
  
  sizes.forEach(size => {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // Background with rounded corners
    ctx.fillStyle = '#0066cc';
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, size * 0.15);
    ctx.fill();
    
    // Cookie circle
    ctx.fillStyle = '#f4a460';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    
    // Chocolate chips
    ctx.fillStyle = '#8b4513';
    const chips = [
      [0.35, 0.4, 0.06],
      [0.6, 0.35, 0.05],
      [0.55, 0.55, 0.07],
      [0.4, 0.6, 0.05]
    ];
    
    chips.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(size * x, size * y, size * r, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // Save PNG
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(__dirname, `icon${size}.png`), buffer);
    console.log(`Generated icon${size}.png`);
  });
  
  console.log('\nPNG icons generated successfully!');
} catch (error) {
  console.error('Error: canvas package not installed');
  console.log('\nTo generate PNG icons, run:');
  console.log('  npm install canvas');
  console.log('  node cookie_plugin/icons/create-png-icons.js');
  console.log('\nOr use the SVG icons (Chrome supports them) by updating manifest.json');
}
