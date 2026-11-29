# Multi-Stage Dockerfile for MediFlow Voice (Production Container)
# Stage 1: Build Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci || npm install

COPY frontend/ ./
RUN npm run build

# Stage 2: Build Backend
FROM node:20-alpine AS backend-builder
WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci || npm install

COPY backend/ ./
RUN npm run build

# Stage 3: Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000
ENV DB_PATH=/app/data/mediflow.db

# Create persistent database folder
RUN mkdir -p /app/data

# Copy production backend dependencies and build
COPY backend/package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY --from=backend-builder /app/backend/dist ./dist
# Copy frontend production bundle to backend public directory
COPY --from=frontend-builder /app/frontend/dist ./public

EXPOSE 5000

CMD ["node", "dist/server.js"]
