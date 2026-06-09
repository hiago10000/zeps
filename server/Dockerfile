FROM node:18-bullseye-slim

# Create app directory
WORKDIR /usr/src/app

# Install dependencies
COPY server/package*.json ./
RUN npm ci --production

# Copy server sources
COPY server/ .

# Copy built frontend assets so Express can serve the SPA
COPY client/dist ./client/dist

# Expose port
EXPOSE 3001

# Start server
CMD ["node", "index.js"]
