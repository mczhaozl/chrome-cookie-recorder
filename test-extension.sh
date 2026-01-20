#!/bin/bash

# Test script for Cookie Recorder extension
# This script helps verify the extension is working correctly

echo "🧪 Cookie Recorder Extension Test"
echo "=================================="
echo ""

# Check if local server is running
echo "1. Checking local server..."
if curl -s http://localhost:3456/health > /dev/null 2>&1; then
  echo "   ✅ Local server is running"
  curl -s http://localhost:3456/health | grep -o '"status":"ok"' > /dev/null && echo "   ✅ Server health check passed"
else
  echo "   ❌ Local server is not running"
  echo "   💡 Start it with: node local-server.js"
fi

echo ""
echo "2. Checking extension files..."
required_files=("manifest.json" "background.js" "popup.js" "options.js" "local-server.js")
for file in "${required_files[@]}"; do
  if [ -f "$file" ]; then
    echo "   ✅ $file exists"
  else
    echo "   ❌ $file is missing"
  fi
done

echo ""
echo "3. Syntax check..."
node -c background.js && echo "   ✅ background.js syntax OK" || echo "   ❌ background.js has syntax errors"
node -c popup.js && echo "   ✅ popup.js syntax OK" || echo "   ❌ popup.js has syntax errors"
node -c options.js && echo "   ✅ options.js syntax OK" || echo "   ❌ options.js has syntax errors"
node -c local-server.js && echo "   ✅ local-server.js syntax OK" || echo "   ❌ local-server.js has syntax errors"

echo ""
echo "4. Test sending cookies to server..."
if curl -s http://localhost:3456/health > /dev/null 2>&1; then
  response=$(curl -s -X POST http://localhost:3456/save-cookies \
    -H "Content-Type: application/json" \
    -d '{
      "timestamp": '$(date +%s000)',
      "url": "https://test.example.com",
      "cookies": "test_cookie=test_value",
      "config": {
        "outputPath": "recorded-cookies.txt"
      }
    }')
  
  if echo "$response" | grep -q '"success":true'; then
    echo "   ✅ Cookie save test passed"
  else
    echo "   ❌ Cookie save test failed"
    echo "   Response: $response"
  fi
else
  echo "   ⏭️  Skipped (server not running)"
fi

echo ""
echo "=================================="
echo "Test completed!"
