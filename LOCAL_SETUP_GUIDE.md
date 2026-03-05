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

## Step 5: Fix the Database Driver for Local Use

The project uses `@neondatabase/serverless` which is designed for cloud environments. For local PostgreSQL, you need to update `server/db.ts`.

Replace the contents of `server/db.ts` with:

```typescript
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import 'dotenv/config';

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
```

Then install dotenv:
```bash
npm install dotenv
```

## Step 6: Push Database Schema

This creates all the tables in your local database:

```bash
npm run db:push
```

If it asks about data loss warnings (first time is fine), confirm with `y`.

## Step 7: Fix Puppeteer for Local PDF Generation

The project has a hardcoded Chromium path for Replit. You need to update it for local use.

In `server/routes.ts`, find this line (around line 1833):
```typescript
executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium'
```

**Remove that line entirely** so it becomes:
```typescript
const browser = await puppeteer.launch({
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
  headless: 'new'
});
```

Puppeteer will automatically download and use its own Chromium.

## Step 8: Fix Vite Config for Local Use

In `vite.config.ts`, the Replit-specific plugins need to be handled. Replace the file with:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
});
```

## Step 9: Create Your First Admin User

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

## Step 10: Start the Application

```bash
npm run dev
```

The app will be available at: **http://localhost:5000**

Login with:
- **Username:** admin
- **Password:** Admin@123

## Step 11: Update .gitignore

Add these to your `.gitignore`:
```
node_modules
dist
.DS_Store
.env
temp-pdfs
*.pdf
server/public
vite.config.ts.*
```

## Troubleshooting

### "DATABASE_URL must be set" error
- Make sure your `.env` file exists in the root directory
- Make sure you installed `dotenv` package
- Make sure `server/db.ts` imports `dotenv/config`

### "Cannot find module @replit/..." error
- Remove Replit-specific plugins from `vite.config.ts` (Step 8)
- You can also uninstall them: `npm uninstall @replit/vite-plugin-cartographer @replit/vite-plugin-runtime-error-modal`

### PDF generation fails
- Make sure you removed the `executablePath` line (Step 7)
- Run `npx puppeteer browsers install chrome` to install Chromium

### Port 5000 already in use (Mac)
- On macOS, AirPlay Receiver uses port 5000. Disable it in System Settings > General > AirDrop & Handoff
- Or change the port in `server/index.ts` (line with `const port = 5000`)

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
