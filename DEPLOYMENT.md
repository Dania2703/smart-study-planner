# 🚀 Deployment Guide - Smart Study Planner

This guide provides comprehensive instructions for deploying the Smart Study Planner application to various platforms.

## 📋 Prerequisites

- Git repository access
- Domain name (optional but recommended)
- Basic understanding of web deployment

## 🌐 Platform Options

### 1. Vercel + Railway (Recommended)

**Best for**: Quick deployment with minimal configuration

#### Frontend Deployment (Vercel)

1. **Connect Repository**
   ```bash
   # Push your code to GitHub
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Visit [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Set build settings:
     - Framework: Vite
     - Root Directory: `frontend`
     - Build Command: `pnpm run build`
     - Output Directory: `dist`

3. **Environment Variables**
   ```env
   VITE_API_URL=https://your-backend-url.railway.app
   ```

#### Backend Deployment (Railway)

1. **Deploy to Railway**
   - Visit [railway.app](https://railway.app)
   - Create new project from GitHub
   - Select your repository
   - Set root directory: `backend`

2. **Environment Variables**
   ```env
   SECRET_KEY=your-super-secret-key-change-in-production
   DATABASE_URL=postgresql://user:pass@host:port/db
   ```

3. **Railway Configuration**
   ```toml
   # railway.toml
   [build]
   builder = "nixpacks"
   
   [deploy]
   startCommand = "uvicorn app.main:app --host 0.0.0.0 --port $PORT"
   ```

### 2. Netlify + Heroku

#### Frontend Deployment (Netlify)

1. **Build Settings**
   - Build command: `cd frontend && pnpm install && pnpm run build`
   - Publish directory: `frontend/dist`

2. **Environment Variables**
   ```env
   VITE_API_URL=https://your-app.herokuapp.com
   ```

#### Backend Deployment (Heroku)

1. **Heroku Setup**
   ```bash
   # Install Heroku CLI
   npm install -g heroku
   
   # Login and create app
   heroku login
   heroku create your-study-planner-api
   ```

2. **Configuration Files**
   ```python
   # Procfile
   web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```

   ```txt
   # runtime.txt
   python-3.11.0
   ```

3. **Deploy**
   ```bash
   git subtree push --prefix=backend heroku main
   ```

### 3. DigitalOcean Droplet

**Best for**: Full control and custom configuration

#### Server Setup

1. **Create Droplet**
   - Ubuntu 22.04 LTS
   - Minimum 2GB RAM
   - Enable monitoring

2. **Initial Server Setup**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install dependencies
   sudo apt install -y python3.11 python3-pip nodejs npm nginx certbot
   
   # Install pnpm
   npm install -g pnpm
   ```

#### Backend Deployment

1. **Clone Repository**
   ```bash
   git clone https://github.com/yourusername/smart-study-planner.git
   cd smart-study-planner/backend
   ```

2. **Setup Python Environment**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

3. **Create Systemd Service**
   ```ini
   # /etc/systemd/system/studyplanner.service
   [Unit]
   Description=Smart Study Planner API
   After=network.target
   
   [Service]
   User=www-data
   Group=www-data
   WorkingDirectory=/var/www/smart-study-planner/backend
   Environment=PATH=/var/www/smart-study-planner/backend/venv/bin
   ExecStart=/var/www/smart-study-planner/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
   Restart=always
   
   [Install]
   WantedBy=multi-user.target
   ```

4. **Start Service**
   ```bash
   sudo systemctl enable studyplanner
   sudo systemctl start studyplanner
   ```

#### Frontend Deployment

1. **Build Frontend**
   ```bash
   cd ../frontend
   pnpm install
   pnpm run build
   ```

2. **Copy to Web Directory**
   ```bash
   sudo cp -r dist/* /var/www/html/
   ```

#### Nginx Configuration

```nginx
# /etc/nginx/sites-available/studyplanner
server {
    listen 80;
    server_name your-domain.com;
    
    # Frontend
    location / {
        root /var/www/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### SSL Certificate

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/studyplanner /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com
```

### 4. Docker Deployment

#### Docker Compose Setup

```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - SECRET_KEY=your-secret-key
      - DATABASE_URL=postgresql://user:pass@db:5432/studyplanner
    depends_on:
      - db
    volumes:
      - ./backend:/app
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - VITE_API_URL=http://localhost:8000
    volumes:
      - ./frontend:/app
      - /app/node_modules

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=studyplanner
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend

volumes:
  postgres_data:
```

#### Dockerfiles

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```dockerfile
# frontend/Dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--host"]
```

#### Deploy with Docker

```bash
# Build and start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🔧 Environment Configuration

### Production Environment Variables

#### Backend (.env)
```env
# Security
SECRET_KEY=your-super-secret-production-key-min-32-chars
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Database
DATABASE_URL=postgresql://user:password@host:port/database

# CORS
ALLOWED_ORIGINS=https://your-frontend-domain.com

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

#### Frontend (.env.production)
```env
VITE_API_URL=https://your-backend-domain.com
VITE_APP_NAME=Smart Study Planner
VITE_APP_VERSION=2.0.0
```

## 📊 Database Setup

### PostgreSQL Production Setup

1. **Create Database**
   ```sql
   CREATE DATABASE studyplanner;
   CREATE USER studyplanner_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE studyplanner TO studyplanner_user;
   ```

2. **Run Migrations**
   ```bash
   # Install Alembic for migrations
   pip install alembic
   
   # Initialize migrations
   alembic init alembic
   
   # Create migration
   alembic revision --autogenerate -m "Initial migration"
   
   # Apply migration
   alembic upgrade head
   ```

### Database Backup

```bash
# Backup
pg_dump -h hostname -U username -d database_name > backup.sql

# Restore
psql -h hostname -U username -d database_name < backup.sql
```

## 🔒 Security Checklist

### Backend Security
- [ ] Change default SECRET_KEY
- [ ] Use HTTPS in production
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Validate all inputs
- [ ] Use environment variables for secrets
- [ ] Regular security updates

### Frontend Security
- [ ] Sanitize user inputs
- [ ] Use HTTPS
- [ ] Implement CSP headers
- [ ] Secure authentication tokens
- [ ] Regular dependency updates

## 📈 Monitoring & Analytics

### Application Monitoring

1. **Health Checks**
   ```python
   # Add to main.py
   @app.get("/health")
   def health_check():
       return {"status": "healthy", "timestamp": datetime.utcnow()}
   ```

2. **Logging Setup**
   ```python
   import logging
   
   logging.basicConfig(
       level=logging.INFO,
       format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
   )
   ```

### Performance Monitoring

- **Sentry**: Error tracking and performance monitoring
- **New Relic**: Application performance monitoring
- **DataDog**: Infrastructure and application monitoring

## 🚀 CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Test Backend
        run: |
          cd backend
          pip install -r requirements.txt
          python -m pytest
      
      - name: Test Frontend
        run: |
          cd frontend
          npm install
          npm run test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Production
        run: |
          # Your deployment script here
```

## 🔧 Troubleshooting

### Common Issues

1. **CORS Errors**
   ```python
   # Fix CORS configuration
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["https://your-frontend-domain.com"],
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )
   ```

2. **Database Connection Issues**
   ```bash
   # Check database connectivity
   psql -h hostname -U username -d database_name -c "SELECT 1;"
   ```

3. **Build Failures**
   ```bash
   # Clear cache and rebuild
   rm -rf node_modules package-lock.json
   npm install
   npm run build
   ```

### Performance Optimization

1. **Frontend Optimization**
   ```javascript
   // Lazy loading
   const Dashboard = lazy(() => import('./pages/Dashboard'));
   
   // Code splitting
   import { loadable } from '@loadable/component';
   ```

2. **Backend Optimization**
   ```python
   # Database connection pooling
   engine = create_engine(
       DATABASE_URL,
       pool_size=20,
       max_overflow=0
   )
   ```

## 📞 Support

For deployment support:
- 📧 Email: deploy@smartstudyplanner.com
- 💬 Discord: [Join our community](https://discord.gg/studyplanner)
- 📖 Documentation: [docs.smartstudyplanner.com](https://docs.smartstudyplanner.com)

---

**Happy Deploying! 🚀**

