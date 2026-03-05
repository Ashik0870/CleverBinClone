# QPG System - Local Setup Guide (VS Code)

---

## Option 1: Connect Replit to VS Code (Easiest)

This lets you edit your Replit project directly from VS Code without downloading anything.

### Step 1: Install the Replit Extension

1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X or Cmd+Shift+X on Mac)
3. Search for **"Replit"**
4. Install the official **Replit** extension

### Step 2: Connect to Your Repl

1. After installing, click the **Replit icon** in the VS Code sidebar (left side)
2. Click **"Log in to Replit"** — it will open your browser to authenticate
3. Once logged in, you'll see your Repls listed
4. Find and click on your **QPG project (workspace)**
5. VS Code will connect to your Repl remotely — you can edit files, use the terminal, and run the app directly

### Step 3: Use the Terminal

1. Open the terminal in VS Code (Ctrl+` or Cmd+`)
2. You're now in the Replit environment — all environment variables are already set
3. Run `npm run dev` to start the app
4. The app runs at: `https://8061afc4-0d32-40e2-9803-2c4917f7e082-00-1otii6l10a8iu.janeway.replit.dev`

### Benefits of This Approach
- No local setup needed — database, env vars, everything is already configured
- Changes sync automatically with Replit
- You get VS Code's full editing power (extensions, shortcuts, themes)
- PDF generation works out of the box (Chromium is pre-installed on Replit)

---

## Option 2: Run the Project Fully Local (Standalone)

Use this if you want to run everything on your own machine without Replit.

### Prerequisites

Install the following on your system before starting:

1. **Node.js v20+** - Download from https://nodejs.org/
2. **PostgreSQL 16** - Download from https://www.postgresql.org/download/
3. **Git** - Download from https://git-scm.com/
4. **Google Chrome** - Required for PDF generation (Puppeteer)
5. **VS Code** - Download from https://code.visualstudio.com/

### Step 1: Get the Project Files

**Option A — Clone via Git (if connected to GitHub):**
```bash
git clone <your-repo-url> qpg-system
cd qpg-system
```

**Option B — Download from Replit:**
1. In your Replit project, click the three dots menu (top left)
2. Click **"Download as zip"**
3. Extract the zip file
4. Open the extracted folder in VS Code

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Set Up PostgreSQL Database

### Option A: Using pgAdmin or psql
```bash
# Open psql terminal
psql -U postgres

# Create the database
CREATE DATABASE qpg_db;

# Exit psql
\q
```

### Option B: Using command line
```bash
createdb -U postgres qpg_db
```

## Step 4: Create the .env File

Copy the example file:
```bash
cp .env.example .env
```

Then edit `.env` with your actual values:

```env
# Database - update password to match your local PostgreSQL password
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/qpg_db
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=YOUR_POSTGRES_PASSWORD
PGDATABASE=qpg_db

# App
APP_URL=http://localhost:5000
SESSION_SECRET=any-random-string-you-want-here-make-it-long
NODE_ENV=development
```

## Step 5: Push Database Schema

This creates all the tables in your local database:

```bash
npm run db:push
```

If it asks about data loss warnings (first time is fine), confirm with `y`.

## Step 7: Install Puppeteer's Chromium (for PDF generation)

```bash
npx puppeteer browsers install chrome
```

If that doesn't work on your system, install Chrome/Chromium manually and set the path in `.env`:
```env
PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable
```

## Step 8: Create Your First Admin User

After the database is set up, you need to create an admin user. Run this script:

```bash
node -e "
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function createAdmin() {
  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  
  // Create institute first
  const instResult = await pool.query(
    \"INSERT INTO institutes (name, code, address, is_active) VALUES ('My Institute', 'INST01', 'Your Address Here', true) RETURNING id\"
  );
  const instituteId = instResult.rows[0].id;
  
  // Create admin user
  await pool.query(
    \"INSERT INTO users (name, username, email, password, role, institute_id, is_active) VALUES ('Admin User', 'admin', 'admin@example.com', $1, 'SUPER_ADMIN', $2, true)\",
    [hashedPassword, instituteId]
  );
  
  console.log('Admin user created!');
  console.log('Username: admin');
  console.log('Password: Admin@123');
  console.log('Institute ID:', instituteId);
  
  await pool.end();
}

createAdmin().catch(console.error);
"
```

## Step 9: Start the Application

```bash
npm run dev
```

The app will be available at: **http://localhost:5000**

Login with:
- **Username:** admin
- **Password:** Admin@123

## Troubleshooting

### "DATABASE_URL must be set" error
- Make sure your `.env` file exists in the root directory with the correct `DATABASE_URL`

### "Cannot find module @replit/..." error
- The code auto-skips Replit plugins outside Replit, but if you get errors:
  `npm uninstall @replit/vite-plugin-cartographer @replit/vite-plugin-runtime-error-modal`

### PDF generation fails
- Run `npx puppeteer browsers install chrome` to install Chromium
- Or set `PUPPETEER_EXECUTABLE_PATH` in your `.env`

### Port 5000 already in use (Mac)
- On macOS, AirPlay Receiver uses port 5000. Disable it in System Settings > General > AirDrop & Handoff
- Or set `PORT=3000` in your `.env`

### Database connection refused
- Make sure PostgreSQL is running: `pg_isready`
- Check your password in `.env` matches your PostgreSQL password
- Make sure the database `qpg_db` exists

## VS Code Recommended Extensions

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Tailwind CSS IntelliSense** - CSS class autocomplete
- **PostgreSQL** (by Chris Kolkman) - Database viewer
- **Thunder Client** - API testing (alternative to Postman)

## Project Structure

```
qpg-system/
├── client/                  # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utilities
│   │   ├── pages/           # Page components
│   │   ├── App.tsx          # Main app with routes
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Global styles
│   └── index.html
├── server/                  # Backend (Express)
│   ├── routes.ts            # API routes + PDF generation
│   ├── auth.ts              # Authentication middleware
│   ├── db.ts                # Database connection
│   ├── storage.ts           # Data access layer
│   ├── email-service.ts     # Email notifications
│   ├── scheduler-service.ts # Cron job scheduler
│   └── index.ts             # Server entry point
├── shared/                  # Shared types/schemas
│   └── schema.ts            # Database schema (Drizzle ORM)
├── .env.example             # Environment variables template
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
└── drizzle.config.ts
```

---

## Deploying to Other Environments (Production)

The codebase is now fully portable. Here's how to deploy to popular platforms:

### What the Code Auto-Detects

| Feature | On Replit | Locally / Other Hosts |
|---|---|---|
| `.env` file loading | Skipped (Replit manages env vars) | Auto-loaded via `dotenv` |
| Vite plugins | Replit plugins loaded | Replit plugins skipped |
| Chromium for PDFs | Uses Replit's pre-installed Chromium | Uses Puppeteer's bundled Chrome or `PUPPETEER_EXECUTABLE_PATH` |
| Port | 5000 (default) | Reads `PORT` from env |

### Environment Variables to Set (on any platform)

These are the minimum required env vars for production:

```
DATABASE_URL=postgresql://user:pass@host:5432/dbname
SESSION_SECRET=<long-random-string>
APP_URL=https://your-domain.com
NODE_ENV=production
PORT=<platform-assigned-port-or-5000>
```

### Deploy to Railway

1. Push code to GitHub
2. Go to https://railway.app and create a new project from your GitHub repo
3. Add a **PostgreSQL** plugin
4. Railway auto-sets `DATABASE_URL` — add the other env vars in Settings > Variables:
   - `SESSION_SECRET`, `APP_URL`, `NODE_ENV=production`
5. Set build command: `npm run build`
6. Set start command: `npm run start`
7. Railway assigns a `PORT` automatically

### Deploy to Render

1. Push code to GitHub
2. Go to https://render.com, create a **Web Service** from your repo
3. Create a **PostgreSQL** database in Render
4. Set environment variables:
   - `DATABASE_URL` (from your Render PostgreSQL)
   - `SESSION_SECRET`, `APP_URL`, `NODE_ENV=production`
5. Build command: `npm run build`
6. Start command: `npm run start`
7. Render assigns `PORT` automatically

### Deploy to DigitalOcean App Platform

1. Push code to GitHub
2. Create an App from your repo on DigitalOcean
3. Add a **Dev Database** (PostgreSQL)
4. Set environment variables in App Settings
5. Build command: `npm run build`
6. Run command: `npm run start`

### Deploy to AWS / VPS (Ubuntu)

```bash
# On your server:
sudo apt update
sudo apt install -y nodejs npm postgresql chromium-browser

# Clone and install
git clone <repo-url> /opt/qpg
cd /opt/qpg
npm install

# Create .env
cp .env.example .env
nano .env   # Fill in your production values

# Set Chromium path for PDF generation
echo 'PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser' >> .env

# Push database schema
npm run db:push

# Build for production
npm run build

# Start with a process manager
npm install -g pm2
pm2 start dist/index.js --name qpg
pm2 save
pm2 startup
```

### Deploy with Docker

Create a `Dockerfile` in the project root:

```dockerfile
FROM node:20-slim

RUN apt-get update && apt-get install -y \
    chromium \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

EXPOSE 5000
CMD ["npm", "run", "start"]
```

Build and run:
```bash
docker build -t qpg-system .
docker run -d -p 5000:5000 --env-file .env qpg-system
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use a strong, random `SESSION_SECRET` (at least 64 characters)
- [ ] Set `APP_URL` to your actual domain (for email links)
- [ ] Use a managed PostgreSQL service (not local)
- [ ] Set up SSL/HTTPS (most platforms handle this automatically)
- [ ] Consider using Redis for session storage instead of memory store for multi-instance deployments
- [ ] Set up database backups
- [ ] Configure SMTP settings in the Admin panel for email notifications
