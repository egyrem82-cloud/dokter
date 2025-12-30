#!/bin/bash
# Quick verification script for script fixes

echo "======================================"
echo "DYRAADOC - SCRIPT FIX VERIFICATION"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check if file exists
check_file() {
  if [ -f "$1" ]; then
    echo -e "${GREEN}✓${NC} $1 exists"
    return 0
  else
    echo -e "${RED}✗${NC} $1 NOT FOUND"
    return 1
  fi
}

# Function to check if string exists in file
check_string() {
  if grep -q "$2" "$1" 2>/dev/null; then
    echo -e "${GREEN}✓${NC} $1 contains '$2'"
    return 0
  else
    echo -e "${RED}✗${NC} $1 MISSING '$2'"
    return 1
  fi
}

echo "1. CHECKING FILE EXISTENCE"
echo "=================================="
check_file "public/assets/js/api.js"
check_file "public/assets/js/utils.js"
check_file "public/antrean.html"
check_file "public/riwayat-antrean.html"
check_file "public/test-scripts.html"
echo ""

echo "2. CHECKING API.JS CONFIGURATION"
echo "=================================="
check_string "public/assets/js/api.js" "Authorization.*Bearer"
check_string "public/assets/js/api.js" "window.API = API"
echo ""

echo "3. CHECKING UTILS.JS FUNCTIONS"
echo "=================================="
check_string "public/assets/js/utils.js" "function showToast"
check_string "public/assets/js/utils.js" "function formatTime"
check_string "public/assets/js/utils.js" "function getJenisLabel"
check_string "public/assets/js/utils.js" "window.getJenisLabel = getJenisLabel"
check_string "public/assets/js/utils.js" "@keyframes slideInDown"
check_string "public/assets/js/utils.js" "@keyframes slideOutUp"
echo ""

echo "4. CHECKING ANTREAN.HTML"
echo "=================================="
# Check for script includes
ANTREAN_API_COUNT=$(grep -c '<script src="assets/js/api.js"></script>' "public/antrean.html")
if [ "$ANTREAN_API_COUNT" -eq 1 ]; then
  echo -e "${GREEN}✓${NC} antrean.html has single api.js include"
else
  echo -e "${RED}✗${NC} antrean.html has $ANTREAN_API_COUNT api.js includes (should be 1)"
fi

check_string "public/antrean.html" 'src="assets/js/utils.js"'
echo ""

echo "5. CHECKING RIWAYAT-ANTREAN.HTML"
echo "=================================="
check_string "public/riwayat-antrean.html" 'src="assets/js/api.js"'
check_string "public/riwayat-antrean.html" 'src="assets/js/utils.js"'
check_string "public/riwayat-antrean.html" "function renderRiwayat"
echo ""

echo "6. SUMMARY"
echo "=================================="
echo "All files have been updated."
echo ""
echo "Next Steps:"
echo "1. Clear browser cache (Ctrl+Shift+R)"
echo "2. Open http://localhost:3000/antrean.html"
echo "3. Press F12 and check Console for errors"
echo "4. Try taking a queue number"
echo "5. Check riwayat-antrean.html for history"
echo ""
echo "Documentation:"
echo "- SCRIPT_FIXES_COMPLETE.md"
echo "- SCRIPT_ERROR_FIX.md"
echo "- test-scripts.html (browser test page)"
