# Use Node.js 20 Alpine as base image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files first for better Docker layer caching
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm ci

# Copy source code
COPY . .

# Accept build-time environment variables for Vite
ARG VITE_WEBRTC_URL
ARG VITE_SESSIONS_URL
ARG VITE_DEPLOYMENT
ARG VITE_VOICE
ARG VITE_AGENT_ID
ARG VITE_AGENT_DESCRIPTION
ARG VITE_PROJECT_URL
ARG VITE_SYSTEM_PROMPT
ARG VITE_API_KEY

# Set environment variables for the build process
ENV VITE_WEBRTC_URL=$VITE_WEBRTC_URL
ENV VITE_SESSIONS_URL=$VITE_SESSIONS_URL
ENV VITE_DEPLOYMENT=$VITE_DEPLOYMENT
ENV VITE_VOICE=$VITE_VOICE
ENV VITE_AGENT_ID=$VITE_AGENT_ID
ENV VITE_AGENT_DESCRIPTION=$VITE_AGENT_DESCRIPTION
ENV VITE_PROJECT_URL=$VITE_PROJECT_URL
ENV VITE_SYSTEM_PROMPT=$VITE_SYSTEM_PROMPT
ENV VITE_API_KEY=$VITE_API_KEY

# Build the Vite application with environment variables
RUN npm run build

# Remove devDependencies to reduce image size
RUN npm ci --only=production && npm cache clean --force

# Expose port
EXPOSE 3000

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Start the production server
CMD ["node", "server/production.js"]
