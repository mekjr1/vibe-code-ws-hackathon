# PACE Generative AI Developer Workshop

This workshop provides a CDK scaffolding for rapid prototyping of AI-powered applications using Amazon Bedrock Knowledge Bases and Agents.

The full-stack template includes pre-built infrastructure, sample implementations, and customizable components that you can use to quickly build and validate your own AI solutions.


### Development Environment

| Tool              | Version  | Installation Guide                                                                                                    | Note                                                                                         |
|-------------------|----------|-----------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------|
| AWS CLI           | Latest   | [Download](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)                             |                                                                                              |
| AWS CDK           | Latest   | [Github](https://github.com/aws/aws-cdk?tab=readme-ov-file#at-a-glance)                                               |                                                                                              |
| Docker            | -        | [Download](https://www.docker.com/products/docker-desktop/)                                                           | Alternative: [Rancher Desktop](https://docs.rancherdesktop.io/getting-started/installation/) |
| Node.js           | ≥20.18.1 | [Download](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm)                                         |                                                                                              |
| PNPM              | 9.15.0   | [Download](https://pnpm.io/)                                                                                          | Package Manager                                                                              |
| Python            | ≥3.12    | [Download](https://www.python.org/downloads/)                                                                         | For OpenAPI schema                                                                           |
| GraphViz          | -        | [Download](https://graphviz.org/download/)                                                                            | For CDK diagrams                                                                             |
| API Testing Tools | -        | Any REST API testing tool such as [Postman](https://www.postman.com/downloads/) or [Bruno](https://www.usebruno.com/) | For API test                                                                                 |


## Getting Started

```bash
pnpm install
```

Then

```bash
pnpm docs:init
```

Open http://localhost:4321 and follow the Getting Started Guide.

## Running the React UI

### Local Development (Default)
```bash
pnpm vite:dev
```

### Hosted Environment (EC2, Cloud Servers)

The React app is now configured to work in hosted environments with multiple deployment options.

#### Quick Setup (Recommended)
```bash
./deploy-hosted.sh
```

This interactive script will:
- Detect your environment and available ports
- Set up Nginx reverse proxy on port 80 (most likely to be accessible)
- Handle both development and production deployments
- Provide clear access URLs

#### Manual Options

**Option 1: Development with Nginx Proxy (Port 80)**
```bash
# Start dev server
pnpm vite:dev

# In another terminal, set up nginx proxy
sudo nginx  # Configure to proxy port 5173 to port 80
```

**Option 2: Production Build (Static Files)**
```bash
cd packages/reactjs_ui
pnpm build
# Serve dist/ folder via nginx on port 80
```

**Option 3: Direct Development Server**
```bash
pnpm vite:dev
# Access via http://your-server-ip:5173 (requires port 5173 to be open)
```

#### Utility Scripts

**Check port availability and connectivity:**
```bash
./check-ports.sh
```

**Get your public access URLs:**
```bash
./get-public-url.sh
```

**Clean up deployment:**
```bash
./cleanup-hosted.sh
```

#### Security Group Requirements

For external access, ensure your EC2 security group allows:
- **Port 80** (HTTP) - for nginx proxy option (recommended)
- **Port 5173** - for direct dev server access (less secure)

#### Access URLs

After deployment, your app will be accessible at:
- **Local**: http://localhost/ (or http://localhost:5173 for direct dev server)
- **Network**: http://[private-ip]/ 
- **External**: http://[public-ip]/ (if you have a public IP and proper security group)

The deployment script will show you the exact URLs for your environment.