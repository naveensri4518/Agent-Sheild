FROM node:20-alpine

# Secure production environment variables
ENV NODE_ENV=production

# Configure workspace folder
WORKDIR /workspace
RUN mkdir -p /workspace/files && chown -R node:node /workspace

# Copy tool gateway script
COPY gateway.js /workspace/gateway.js

# Demote process privileges to non-root for container safety
USER node

# Keep container alive silently for command-execution sessions
CMD ["tail", "-f", "/dev/null"]
