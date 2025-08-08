#!/bin/bash

# Get EC2 public IP for external access
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null)

if [ -n "$PUBLIC_IP" ]; then
    echo "🌐 Your React app will be accessible at:"
    echo "   External: http://$PUBLIC_IP:5173/"
    echo "   Local:    http://localhost:5173/"
    echo ""
    echo "⚠️  Make sure your EC2 security group allows inbound traffic on port 5173"
    echo "   from your IP address or 0.0.0.0/0 (less secure but simpler for testing)"
else
    echo "❌ Could not retrieve public IP. You might not be running on EC2."
    echo "   The app will still be accessible locally at http://localhost:5173/"
fi
