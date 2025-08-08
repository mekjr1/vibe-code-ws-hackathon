#!/bin/bash

echo "🧹 Cleaning up hosted deployment..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Stop dev server
echo "Stopping React dev server..."
pkill -f "vite.*--host" 2>/dev/null && echo -e "${GREEN}✅ Dev server stopped${NC}" || echo "No dev server running"

# Remove nginx config
if [ -f /etc/nginx/sites-enabled/react-app ]; then
    echo "Removing Nginx configuration..."
    sudo rm -f /etc/nginx/sites-enabled/react-app
    sudo rm -f /etc/nginx/sites-available/react-app
    
    # Restore default nginx page if it exists
    if [ -f /etc/nginx/sites-available/default ]; then
        sudo ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/
    fi
    
    # Reload nginx
    if sudo nginx -t; then
        sudo systemctl reload nginx
        echo -e "${GREEN}✅ Nginx configuration cleaned up${NC}"
    else
        echo -e "${RED}❌ Nginx configuration error${NC}"
    fi
else
    echo "No Nginx configuration found"
fi

# Clean up log files
if [ -f /tmp/vite-dev.log ]; then
    rm -f /tmp/vite-dev.log
    echo -e "${GREEN}✅ Log files cleaned up${NC}"
fi

# Clean up build files (optional)
read -p "Remove build files (dist directory)? [y/N]: " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -d "packages/reactjs_ui/dist" ]; then
        rm -rf packages/reactjs_ui/dist
        echo -e "${GREEN}✅ Build files removed${NC}"
    fi
fi

echo -e "${GREEN}🎉 Cleanup complete!${NC}"
echo ""
echo "Your system is back to its original state."
echo "You can now run the deployment script again if needed."
