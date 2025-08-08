#!/bin/bash

set -e

echo "🚀 Setting up React app for hosted environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get public IP
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "")
PRIVATE_IP=$(hostname -I | awk '{print $1}')

echo -e "${BLUE}Detected IPs:${NC}"
echo "  Private IP: $PRIVATE_IP"
if [ -n "$PUBLIC_IP" ]; then
    echo "  Public IP:  $PUBLIC_IP"
else
    echo "  Public IP:  Not available (not on EC2 or no public IP)"
fi
echo ""

# Function to check if port is accessible
check_port() {
    local port=$1
    if netstat -tlnp 2>/dev/null | grep -q ":$port "; then
        return 0
    else
        return 1
    fi
}

# Function to setup nginx reverse proxy
setup_nginx_proxy() {
    local target_port=$1
    local proxy_port=${2:-80}
    
    echo -e "${YELLOW}Setting up Nginx reverse proxy...${NC}"
    
    # Create nginx config
    sudo tee /etc/nginx/sites-available/react-app > /dev/null <<EOF
server {
    listen $proxy_port;
    server_name _;
    
    # Serve static files directly if they exist
    location / {
        try_files \$uri @proxy;
    }
    
    # Proxy to Vite dev server
    location @proxy {
        proxy_pass http://127.0.0.1:$target_port;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # WebSocket support for HMR
        proxy_set_header Connection "upgrade";
    }
    
    # Handle static assets
    location /assets/ {
        proxy_pass http://127.0.0.1:$target_port;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

    # Enable the site
    sudo ln -sf /etc/nginx/sites-available/react-app /etc/nginx/sites-enabled/
    
    # Remove default site if it exists
    sudo rm -f /etc/nginx/sites-enabled/default
    
    # Test nginx config
    if sudo nginx -t; then
        sudo systemctl reload nginx
        echo -e "${GREEN}✅ Nginx proxy configured successfully${NC}"
        return 0
    else
        echo -e "${RED}❌ Nginx configuration failed${NC}"
        return 1
    fi
}

# Function to build and serve static files
setup_static_serve() {
    echo -e "${YELLOW}Building React app for production...${NC}"
    
    cd packages/reactjs_ui
    pnpm build
    
    if [ -d "dist" ]; then
        echo -e "${YELLOW}Setting up Nginx to serve static files...${NC}"
        
        # Create nginx config for static files
        sudo tee /etc/nginx/sites-available/react-app > /dev/null <<EOF
server {
    listen 80;
    server_name _;
    
    root $(pwd)/dist;
    index index.html;
    
    # Handle client-side routing
    location / {
        try_files \$uri \$uri/ /index.html;
    }
    
    # Cache static assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
}
EOF
        
        sudo ln -sf /etc/nginx/sites-available/react-app /etc/nginx/sites-enabled/
        sudo rm -f /etc/nginx/sites-enabled/default
        
        if sudo nginx -t && sudo systemctl reload nginx; then
            echo -e "${GREEN}✅ Static site deployed successfully${NC}"
            return 0
        else
            echo -e "${RED}❌ Static site deployment failed${NC}"
            return 1
        fi
    else
        echo -e "${RED}❌ Build failed - dist directory not found${NC}"
        return 1
    fi
}

# Function to start dev server in background
start_dev_server() {
    echo -e "${YELLOW}Starting React dev server...${NC}"
    
    # Kill any existing dev server
    pkill -f "vite.*--host" 2>/dev/null || true
    
    # Start dev server in background
    cd packages/reactjs_ui
    nohup pnpm dev > /tmp/vite-dev.log 2>&1 &
    DEV_PID=$!
    
    # Wait for server to start
    echo "Waiting for dev server to start..."
    for i in {1..30}; do
        if curl -s http://localhost:5173 > /dev/null 2>&1; then
            echo -e "${GREEN}✅ Dev server started (PID: $DEV_PID)${NC}"
            return 0
        fi
        sleep 1
    done
    
    echo -e "${RED}❌ Dev server failed to start${NC}"
    return 1
}

# Main deployment logic
echo "Choose deployment method:"
echo "1. Development server with Nginx proxy (recommended for development)"
echo "2. Production build with static file serving (recommended for production)"
echo "3. Development server only (port 5173)"
echo ""
read -p "Enter choice (1-3): " choice

case $choice in
    1)
        echo -e "${BLUE}Setting up development server with Nginx proxy...${NC}"
        cd /workshop/bedrock-agent-knowledge-base-actions-workshop-main
        
        if start_dev_server && setup_nginx_proxy 5173 80; then
            echo -e "${GREEN}🎉 Deployment successful!${NC}"
            echo ""
            echo "Your React app is now accessible at:"
            echo "  Local:    http://localhost/"
            echo "  Network:  http://$PRIVATE_IP/"
            if [ -n "$PUBLIC_IP" ]; then
                echo "  External: http://$PUBLIC_IP/"
            fi
            echo ""
            echo "Dev server logs: tail -f /tmp/vite-dev.log"
            echo "To stop: sudo systemctl stop nginx && pkill -f 'vite.*--host'"
        else
            echo -e "${RED}❌ Deployment failed${NC}"
            exit 1
        fi
        ;;
    2)
        echo -e "${BLUE}Setting up production build with static serving...${NC}"
        cd /workshop/bedrock-agent-knowledge-base-actions-workshop-main
        
        if setup_static_serve; then
            echo -e "${GREEN}🎉 Production deployment successful!${NC}"
            echo ""
            echo "Your React app is now accessible at:"
            echo "  Local:    http://localhost/"
            echo "  Network:  http://$PRIVATE_IP/"
            if [ -n "$PUBLIC_IP" ]; then
                echo "  External: http://$PUBLIC_IP/"
            fi
        else
            echo -e "${RED}❌ Production deployment failed${NC}"
            exit 1
        fi
        ;;
    3)
        echo -e "${BLUE}Starting development server only...${NC}"
        cd /workshop/bedrock-agent-knowledge-base-actions-workshop-main
        
        if start_dev_server; then
            echo -e "${GREEN}🎉 Dev server started!${NC}"
            echo ""
            echo "Your React app is accessible at:"
            echo "  Local:    http://localhost:5173/"
            echo "  Network:  http://$PRIVATE_IP:5173/"
            if [ -n "$PUBLIC_IP" ]; then
                echo "  External: http://$PUBLIC_IP:5173/ (if port 5173 is open)"
            fi
            echo ""
            echo "⚠️  Make sure port 5173 is open in your security group"
            echo "Dev server logs: tail -f /tmp/vite-dev.log"
        else
            echo -e "${RED}❌ Dev server failed to start${NC}"
            exit 1
        fi
        ;;
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${YELLOW}Security Notes:${NC}"
echo "- For external access, ensure your security group allows HTTP (port 80) or the appropriate port"
echo "- For production use, consider setting up HTTPS with SSL certificates"
echo "- The development server includes hot reloading and is not optimized for production traffic"
