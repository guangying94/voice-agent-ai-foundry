# Azure AI Realtime Agent with Supervisor Integration

[![Docker](https://img.shields.io/badge/Docker-Ready-blue?logo=docker)](https://docker.com)
[![Azure](https://img.shields.io/badge/Azure-OpenAI-0078d4?logo=microsoft-azure)](https://azure.microsoft.com/en-us/services/cognitive-services/openai-service/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19+-61dafb?logo=react)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue?logo=typescript)](https://typescriptlang.org)

A sophisticated voice-first AI assistant that combines Azure OpenAI's GPT-4o Realtime API with Azure AI Foundry supervisor agents for enhanced domain expertise.

## 🚀 Features

- 🎤 **Real-time Voice Conversation**: WebRTC-based voice interaction using GPT-4o Realtime API
- 🧠 **Supervisor Agent Integration**: Seamlessly delegates complex queries to specialized Azure AI Foundry agents
- 🏗️ **Dual Architecture**: Frontend handles real-time voice, backend provides expert consultation
- ⚙️ **Environment Flexible**: Supports both development and production configurations
- 🔧 **Easy Setup**: One-command deployment with comprehensive documentation

## ⚡ Quick Start

```bash
# 1. Clone and setup
git clone <your-repo-url>
cd agent-app
./setup.sh

# 2. Configure environment
# Edit .env with your Azure credentials

# 3. Run development
npm run dev

# 4. Or run production
docker compose up --build
```

## 🏗️ Architecture

### Frontend (React + WebRTC)
- **Real-time Voice Processing**: Direct WebRTC connection to Azure OpenAI GPT-4o Realtime API
- **Function Calling**: Automatically calls supervisor agent when specialized knowledge is needed
- **Dynamic Configuration**: Environment-driven settings for different deployment scenarios

### Backend (Express.js)
- **Supervisor Agent Proxy**: Interfaces with Azure AI Foundry agents for domain expertise
- **Conversation Management**: Maintains conversation context across real-time and supervisor interactions
- **Azure Integration**: Uses Azure Identity for secure authentication with AI services

### Integration Flow
```
User Voice → GPT-4o Realtime → Function Call → Supervisor Agent → Expert Response → Voice Output
```

## 🛠️ Prerequisites

- **Node.js 20+**
- **Docker** (for containerized deployment)
- **Azure Subscription** with:
  - Azure OpenAI Service (GPT-4o Realtime preview access)
  - Azure AI Foundry project with deployed agents
  - Service Principal for authentication

## ⚙️ Environment Variables

### 🔧 Build-Time Variables (Frontend - VITE_*)
These are baked into the JavaScript bundle during build and **cannot be changed at runtime**:

```bash
# Azure OpenAI Realtime API
VITE_WEBRTC_URL=https://<region>.realtimeapi-preview.ai.azure.com/v1/realtimertc
VITE_SESSIONS_URL=https://<azure-open-ai>.cognitiveservices.azure.com/openai/realtimeapi/sessions?api-version=2025-04-01-preview
VITE_API_KEY=your_azure_openai_api_key
VITE_DEPLOYMENT=gpt-4o-realtime-preview
VITE_VOICE=verse

# Default Agent Configuration
VITE_AGENT_ID=your_supervisor_agent_id
VITE_AGENT_DESCRIPTION="Supervisor Agent"
VITE_PROJECT_URL=https://your-ai-foundry.services.ai.azure.com/api/projects/your-project
VITE_SYSTEM_PROMPT="You are a helpful AI assistant..."
```

### 🏃‍♂️ Runtime Variables (Backend)
These can be changed without rebuilding the application:

```bash
# Server Configuration
PORT=3000

# Azure Authentication
AZURE_CLIENT_ID=your_service_principal_client_id
AZURE_CLIENT_SECRET=your_service_principal_secret
AZURE_TENANT_ID=your_azure_tenant_id

# Supervisor Agent
SUPERVISOR_AGENT_ID=your_supervisor_agent_id
SUPERVISOR_AGENT_PROJECT_URL=https://your-ai-foundry.services.ai.azure.com/api/projects/your-project
SUPERVISOR_AGENT_DESCRIPTION="Supervisor Agent"
```

## 🚀 Quick Start

### 1. Clone and Setup
```bash
git clone <repository-url>
cd agent-app
cp .env.example .env
# Edit .env with your Azure credentials and endpoints
```

### 2. Development Mode
```bash
npm install
npm run dev
```
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### 3. Production Build
```bash
npm run build
node server/production.js
```
- Application: http://localhost:3000

## 🐳 Docker Deployment

### Option 1: Docker Compose (Recommended)
```bash
# Ensure .env file is configured
docker compose up --build
```

### Option 2: Manual Docker Build
```bash
# Build with environment variables
docker build \
  --build-arg VITE_WEBRTC_URL="$VITE_WEBRTC_URL" \
  --build-arg VITE_SESSIONS_URL="$VITE_SESSIONS_URL" \
  --build-arg VITE_API_KEY="$VITE_API_KEY" \
  --build-arg VITE_DEPLOYMENT="$VITE_DEPLOYMENT" \
  --build-arg VITE_VOICE="$VITE_VOICE" \
  --build-arg VITE_AGENT_ID="$VITE_AGENT_ID" \
  --build-arg VITE_AGENT_DESCRIPTION="$VITE_AGENT_DESCRIPTION" \
  --build-arg VITE_PROJECT_URL="$VITE_PROJECT_URL" \
  --build-arg VITE_SYSTEM_PROMPT="$VITE_SYSTEM_PROMPT" \
  -t agent-app .

# Run with runtime variables
docker run -p 3000:3000 \
  -e AZURE_CLIENT_ID="$AZURE_CLIENT_ID" \
  -e AZURE_CLIENT_SECRET="$AZURE_CLIENT_SECRET" \
  -e AZURE_TENANT_ID="$AZURE_TENANT_ID" \
  -e SUPERVISOR_AGENT_ID="$SUPERVISOR_AGENT_ID" \
  -e SUPERVISOR_AGENT_PROJECT_URL="$SUPERVISOR_AGENT_PROJECT_URL" \
  agent-app
```

## 🔐 Azure Setup Guide

### 1. Azure OpenAI Service
1. Create Azure OpenAI resource
2. Deploy `gpt-4o-realtime-preview` model
3. Enable Realtime API access
4. Get API key and endpoint URL

### 2. Azure AI Foundry
1. Create AI Foundry project
2. Deploy supervisor agents with domain expertise
3. Note project URL and agent IDs

### 3. Service Principal
```bash
# Create service principal for application authentication
az ad sp create-for-rbac --name "agent-app" \
  --role "Azure AI Developer" \
  --scopes "/subscriptions/<sub-id>/resourceGroups/<rg-name>"
```

## 📁 Project Structure
```
├── src/
│   ├── components/RealtimeAgent.tsx    # Main voice interface
│   ├── components/SessionLogs.tsx      # Debug/monitoring UI
│   └── components/SettingsPage.tsx     # Agent configuration
├── server/
│   ├── index.js                       # Development backend
│   └── production.js                  # Production server
├── Dockerfile                         # Container definition
└── docker-compose.yml                # Orchestration config
```

## 🎯 How It Works

1. **Voice Input**: User speaks to the application via WebRTC
2. **Real-time Processing**: GPT-4o processes voice in real-time
3. **Function Detection**: AI determines when expert knowledge is needed
4. **Supervisor Call**: Backend queries Azure AI Foundry supervisor agent
5. **Expert Response**: Specialized agent provides domain-specific answer
6. **Voice Output**: Response is spoken back to user

## 🔧 Configuration

### Agent Settings
- **Agent ID**: Specific supervisor agent to consult
- **System Prompt**: Instructions for the real-time AI
- **Project URL**: Azure AI Foundry project endpoint
- **Voice Settings**: Voice characteristics for speech synthesis

### Development vs Production
- **Development**: API calls to `localhost:3001` (separate services)
- **Production**: Unified container serving both frontend and API

## 🐛 Troubleshooting

### Common Issues
1. **WebRTC Connection Fails**: Check Azure OpenAI endpoint and API key
2. **Supervisor Agent Errors**: Verify Azure authentication and agent deployment
3. **Container Build Fails**: Ensure all VITE_ variables are provided as build args
4. **Runtime Errors**: Check Azure service principal permissions

### Debug Mode
Enable detailed logging by checking "Session Logs" in the application UI.

## 🚀 Credits & References
- [OpenAI Realtime Agent](https://github.com/openai/openai-realtime-agents)
- [Azure OpenAI Realtime WebRTC](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/how-to/realtime-audio-webrtc)
- [VoiceBot - Learning from Customer Implementation](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/voice-bot-gpt-4o-realtime-best-practices---a-learning-from-customer-journey/4373584)
