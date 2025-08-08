#!/bin/bash

# AGRICRÉDITO Deployment Script
set -e

echo "🚀 Deploying AGRICRÉDITO Platform..."

# Check prerequisites
command -v aws >/dev/null 2>&1 || { echo "❌ AWS CLI is required but not installed. Aborting." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed. Aborting." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed. Aborting." >&2; exit 1; }

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Deploy CDK Infrastructure
echo "🏗️ Deploying AWS infrastructure..."
cd cdk
npm install
npm run build
npm run deploy

# Get CDK outputs
echo "📋 Getting deployment outputs..."
API_URL=$(aws cloudformation describe-stacks --stack-name AgricreditoStack --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' --output text)
USER_POOL_ID=$(aws cloudformation describe-stacks --stack-name AgricreditoStack --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' --output text)
USER_POOL_CLIENT_ID=$(aws cloudformation describe-stacks --stack-name AgricreditoStack --query 'Stacks[0].Outputs[?OutputKey==`UserPoolClientId`].OutputValue' --output text)
DISTRIBUTION_URL=$(aws cloudformation describe-stacks --stack-name AgricreditoStack --query 'Stacks[0].Outputs[?OutputKey==`DistributionUrl`].OutputValue' --output text)
WEBSITE_BUCKET=$(aws cloudformation describe-stacks --stack-name AgricreditoStack --query 'Stacks[0].Outputs[?OutputKey==`WebsiteBucketName`].OutputValue' --output text)

echo "✅ Infrastructure deployed successfully!"
echo "   API URL: $API_URL"
echo "   User Pool ID: $USER_POOL_ID"
echo "   Distribution URL: $DISTRIBUTION_URL"

# Build and deploy frontend
echo "🎨 Building and deploying frontend..."
cd ../frontend
npm install

# Update Amplify configuration
echo "⚙️ Updating frontend configuration..."
sed -i.bak "s|userPoolId: 'us-east-1_XXXXXXXXX'|userPoolId: '$USER_POOL_ID'|g" src/main.jsx
sed -i.bak "s|userPoolClientId: 'XXXXXXXXXXXXXXXXXXXXXXXXXX'|userPoolClientId: '$USER_POOL_CLIENT_ID'|g" src/main.jsx
sed -i.bak "s|endpoint: 'https://api.example.com'|endpoint: '$API_URL'|g" src/main.jsx

# Build frontend
npm run build

# Deploy to S3
echo "☁️ Uploading to S3..."
aws s3 sync dist/ s3://$WEBSITE_BUCKET --delete

# Invalidate CloudFront
echo "🔄 Invalidating CloudFront cache..."
DISTRIBUTION_ID=$(aws cloudfront list-distributions --query "DistributionList.Items[?Origins.Items[0].DomainName=='$WEBSITE_BUCKET.s3-website-us-west-2.amazonaws.com'].Id" --output text)
if [ ! -z "$DISTRIBUTION_ID" ]; then
  aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*" > /dev/null
  echo "   CloudFront cache invalidated"
else
  echo "   CloudFront distribution not found, skipping cache invalidation"
fi

echo ""
echo "🎉 AGRICRÉDITO deployed successfully!"
echo ""
echo "📱 Frontend URL: $DISTRIBUTION_URL"
echo "🔗 API URL: $API_URL"
echo ""
echo "📝 Next steps:"
echo "   1. Visit the frontend URL to access the platform"
echo "   2. Create a user account to get started"
echo "   3. Use 'Create Sample Data' to populate test data"
echo "   4. Explore the financial dashboard and AI assistant"
echo ""
echo "🤖 Try asking the AI assistant:"
echo "   - ¿Cuánto debo actualmente?"
echo "   - ¿Cuándo es mi próximo pago?"
echo "   - Muéstrame mis ingresos del último mes"
echo ""