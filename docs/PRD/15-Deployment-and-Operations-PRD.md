# PRD 15 — Deployment & Operations Guide

## 1. Document Control
- **Document ID:** `PRD-15-DEPLOYMENT-OPERATIONS`
- **Component Owner:** Keshava (Backend, Server & Operations) & Jayesh (Build & PWA)
- **Contributors:** Kamal (Voice & Audio Config), Team Epoch Zero
- **Status:** APPROVED / PRODUCTION READY
- **Version:** 1.0.0
- **Last Updated:** 2026-11-30

---

## 2. Executive Summary & Objective

**MediFlow Voice** is designed for zero-friction deployment. In public health infrastructure, complex multi-container microservice architectures or distributed database clusters introduce severe maintenance hurdles and failure points.

MediFlow Voice provides two primary deployment topologies:
1. **Standalone Local Deployment (Air-Gapped / Hospital Desktop):** Runs directly on any standard Windows, Linux, or macOS machine inside the hospital OPD. It requires only Node.js 18+ and no external cloud database.
2. **Networked Hospital Intranet / Cloud Production Deployment:** Runs behind a lightweight reverse proxy (Nginx or Caddy) with TLS termination, serving connected hospital tablets, doctor cabins, lobby TV displays, and patient smartphones.

---

## 3. System Requirements & Hardware Specifications

### 3.1 Minimum Hardware (Hospital Server / Reception PC)
- **CPU:** Dual-Core 2.0 GHz or higher (Intel Core i3 / AMD Ryzen 3 or equivalent)
- **RAM:** Minimum 2 GB (4 GB recommended)
- **Disk Space:** 500 MB for application runtime + 1 GB for annual log/archive storage
- **Network:** 100 Mbps Ethernet / 2.4GHz Wi-Fi local hospital network
- **Operating System:** Windows 10/11, Ubuntu 20.04/22.04 LTS, Debian 11/12, or macOS 12+

### 3.2 Software Prerequisites
- **Node.js:** v18.0.0 or higher (v20 LTS recommended)
- **npm:** v9.0.0 or higher
- **Modern Web Browser:** Chrome 90+, Edge 90+, Safari 14+ (for Web Speech API and Web Audio API support)

---

## 4. Environment Configuration (`.env`)

### 4.1 Backend Environment Variables (`backend/.env`)
```bash
# Server Port & Host Binding
PORT=5000
HOST=0.0.0.0

# Hospital Information
HOSPITAL_NAME="City Civil Hospital"
HOSPITAL_TZ="Asia/Kolkata"

# Security & Secrets
SESSION_SECRET="mediflow-super-secret-hmac-key-2026-production"
PIN_HMAC_SECRET="mediflow-pin-encryption-secret-key-9821"

# CORS Configuration (Comma-separated)
CORS_ALLOWED_ORIGINS="http://localhost:3000,http://127.0.0.1:3000,http://192.168.1.100:3000"

# Sarvam AI API Configuration (Optional - falls back to Web Speech if omitted)
SARVAM_API_KEY=""
SARVAM_TTS_API_URL="https://api.sarvam.ai/text-to-speech"

# Webhook Notifications (Optional)
NOTIFICATION_WEBHOOK_URL=""
```

### 4.2 Frontend Environment Variables (`frontend/.env`)
```bash
VITE_API_BASE_URL="http://localhost:5000/api"
VITE_HOSPITAL_NAME="City Civil Hospital"
VITE_ENABLE_SARVAM_FALLBACK="true"
```

---

## 5. Step-by-Step Installation & Local Run Guide

### Step 1: Clone Repository
```bash
git clone https://github.com/KartikHariramani/Team-Epoch-Zero-Wisper-Flow-Hackathon.git
cd Team-Epoch-Zero-Wisper-Flow-Hackathon
```

### Step 2: Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 3: Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### Step 4: Run Application in Development Mode
- **Terminal 1 (Backend Server):**
  ```bash
  cd backend
  npm run dev
  # Server starts on http://localhost:5000
  ```
- **Terminal 2 (Frontend Client):**
  ```bash
  cd frontend
  npm run dev -- --host 0.0.0.0 --port 3000
  # Client starts on http://localhost:3000
  ```

---

## 6. Production Deployment & Process Supervision

### 6.1 Building Frontend Static Assets
```bash
cd frontend
npm run build
# Generates production distribution bundle in frontend/dist/
```

### 6.2 Process Supervision with PM2
To ensure uninterrupted operation, run the backend service under PM2:
```bash
# Install PM2 globally
npm install -g pm2

# Start backend daemon
cd backend
pm2 start npm --name "mediflow-backend" -- run start

# Save PM2 process list to reboot automatically
pm2 save
pm2 startup
```

### 6.3 Reverse Proxy Configuration (Nginx)
```nginx
server {
    listen 80;
    server_name mediflow.hospital.local;

    # Static Frontend PWA
    location / {
        root /var/www/mediflow/frontend/dist;
        try_files $uri $uri/ /index.html;
        expires 1d;
    }

    # Backend REST API
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 7. Administrative CLI & Operational Maintenance

### 7.1 Emergency Admin Password Reset
If the administrator loses login credentials, run the built-in CLI reset tool:
```bash
cd backend
node -e "require('./src/security/password.ts').resetAdminPassword('NewSecurePassword@123')"
```

### 7.2 Manual Daily Rollover Execution
To manually trigger the midnight queue rollover and create historical archives:
```bash
cd backend
npm run rollover
```

### 7.3 Data Backup & Disaster Recovery
- **Backup Command:**
  ```bash
  cp backend/data/mediflow.json /var/backups/mediflow_$(date +%Y%m%d_%H%M%S).json
  ```
- **Restore Command:**
  ```bash
  cp /var/backups/mediflow_20261130_080000.json backend/data/mediflow.json
  pm2 restart mediflow-backend
  ```

---

## 8. Acceptance Criteria

- **`DEP-AC-01`**: Backend server starts cleanly on port 5000 and responds to `/api/public/health`.
- **`DEP-AC-02`**: Frontend static build bundles without runtime errors and runs under standard static web servers.
- **`DEP-AC-03`**: PM2 process supervisor automatically restarts the backend within 3 seconds of an unexpected exit.
- **`DEP-AC-04`**: Admin password reset CLI allows credential recovery without wiping queue data.
