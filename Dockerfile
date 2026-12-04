# ==============================================================================
# MP-X Global Solutions - Frontend Multi-Stage Dockerfile (Vite Build + NGINX)
# ==============================================================================

# ----------------------------------------------------
# Stage 1: Build Vite React Production Bundle
# ----------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy frontend source files
COPY . .

# Build production bundle with increased Node memory
ENV NODE_OPTIONS="--max-old-space-size=8192"
RUN npm run build

# ----------------------------------------------------
# Stage 2: Serve Production Assets via NGINX Alpine
# ----------------------------------------------------
FROM nginx:alpine

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built distribution files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom NGINX configuration (handles SPA routing, gzip, and backend proxying)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# Healthcheck to verify NGINX is responding
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
