#!/bin/bash

echo "🔍 Checking port accessibility..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Get IPs
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "")
PRIVATE_IP=$(hostname -I | awk '{print $1}')

echo "Server IPs:"
echo "  Private: $PRIVATE_IP"
if [ -n "$PUBLIC_IP" ]; then
    echo "  Public:  $PUBLIC_IP"
fi
echo ""

# Check common ports
PORTS=(80 8080 3000 4321 5173)

echo "Port Status:"
for port in "${PORTS[@]}"; do
    if netstat -tlnp 2>/dev/null | grep -q ":$port "; then
        service=$(netstat -tlnp 2>/dev/null | grep ":$port " | awk '{print $7}' | cut -d'/' -f2 | head -1)
        echo -e "  Port $port: ${GREEN}LISTENING${NC} ($service)"
    else
        echo -e "  Port $port: ${RED}CLOSED${NC}"
    fi
done

echo ""
echo "🌐 Testing external connectivity..."

# Test if we can reach ourselves on port 80
if curl -s --connect-timeout 5 http://localhost:80 > /dev/null 2>&1; then
    echo -e "  Port 80: ${GREEN}Accessible locally${NC}"
else
    echo -e "  Port 80: ${RED}Not accessible locally${NC}"
fi

# Test if we can reach ourselves on port 5173
if curl -s --connect-timeout 5 http://localhost:5173 > /dev/null 2>&1; then
    echo -e "  Port 5173: ${GREEN}Accessible locally${NC}"
else
    echo -e "  Port 5173: ${RED}Not accessible locally${NC}"
fi

echo ""
echo "💡 Recommendations:"
if netstat -tlnp 2>/dev/null | grep -q ":80 "; then
    echo "  ✅ Port 80 is available - you can use the Nginx proxy option"
else
    echo "  ⚠️  Port 80 is not in use - perfect for Nginx proxy"
fi

if [ -n "$PUBLIC_IP" ]; then
    echo "  🌍 Public IP detected - external access possible with proper security group"
    echo "     Make sure to allow inbound HTTP (port 80) in your EC2 security group"
else
    echo "  🏠 No public IP - only local/VPC access available"
fi
