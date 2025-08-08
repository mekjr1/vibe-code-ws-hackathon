# AGRICRÉDITO - Financial Assistant Platform

AGRICRÉDITO is an innovative financial platform designed for agricultural producers in Mexico, providing intelligent financing and strategic guidance powered by AI technology.

## Features

- **Financial Dashboard** - Real-time view of loans, payments, sales, and crops
- **AI Assistant** - Spanish-language financial advisor powered by Amazon Bedrock
- **Interactive Charts** - Debt evolution and revenue/expense visualization
- **Sample Data Generation** - Quick setup with realistic agricultural financial data
- **Secure Authentication** - AWS Cognito user management

## Architecture

- **Frontend**: React + Vite + AWS Amplify
- **Backend**: AWS CDK + Lambda + DynamoDB
- **AI**: Amazon Bedrock (Claude 3 Sonnet)
- **Infrastructure**: API Gateway + CloudFront + S3

## Quick Start

1. **Prerequisites**
   ```bash
   aws configure
   npm install -g aws-cdk
   ```

2. **Deploy**
   ```bash
   ./deploy.sh
   ```

3. **Access**
   - Visit the CloudFront URL provided after deployment
   - Create an account and sign in
   - Click "Crear Datos de Ejemplo" to populate sample data

## Project Structure

```
hackathon/
├── cdk/                    # AWS CDK infrastructure
│   ├── lib/               # Stack definitions
│   ├── lambda/            # Lambda functions
│   └── bin/               # CDK app entry point
├── frontend/              # React application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   └── main.jsx       # App configuration
│   └── dist/              # Build output
├── deploy.sh              # Deployment script
└── .github/workflows/     # CI/CD pipeline
```

## Development

1. **CDK Development**
   ```bash
   cd cdk
   npm install
   npm run build
   npm run deploy
   ```

2. **Frontend Development**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## AI Assistant Capabilities

The AI assistant can help with:
- Current debt inquiries: "¿Cuánto debo actualmente?"
- Payment schedules: "¿Cuándo es mi próximo pago?"
- Revenue analysis: "Muéstrame mis ingresos del último mes"
- Financial projections and recommendations

## Sample Data

The platform includes sample data generation for:
- Agricultural loans (tomato cultivation)
- Payment history (6 months)
- Sales records (12 months)
- Crop information

## Security

- AWS Cognito authentication
- API Gateway with CORS
- DynamoDB encryption at rest
- CloudFront HTTPS enforcement

## License

This project was developed for educational purposes as part of an AWS hackathon.