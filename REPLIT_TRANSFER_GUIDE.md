# CivicDuty → Replit Transfer Guide

Follow these steps to move your CivicDuty project to Replit and continue development there.

## Prerequisites
- Replit account (free or paid - free tier should work for development)
- Your code is currently in `/Users/bo/CivicDuty`
- You have a GitHub account (optional but recommended - makes transfer much easier)

---

## Step 1: Clean Up Your Local Project (Before Transfer)

Before moving to Replit, let's prepare your project:

### 1.1 Remove node_modules and build artifacts
These are large and get reinstalled on Replit. Run these commands in your project root:

```bash
rm -rf node_modules
rm -rf apps/api/node_modules
rm -rf apps/mobile/node_modules
rm -rf apps/api/.next
```

### 1.2 Check your .gitignore
Make sure it includes:
```
node_modules/
.next/
.env
.env.local
.expo/
```

### 1.3 Create .env files template (if not already there)
In the root and in `apps/api/`, create `.env.example` files showing what env vars are needed (without secrets).

---

## Step 2: Push to GitHub (Recommended Path)

### 2.1 Create a GitHub repository
1. Go to github.com and create a new repository called `civicduty`
2. Do NOT initialize with README/gitignore (you have these locally)

### 2.2 Push your code
From your local `/Users/bo/CivicDuty` directory:

```bash
git remote add origin https://github.com/YOUR_USERNAME/civicduty.git
git branch -M main
git push -u origin main
```

### 2.3 Verify on GitHub
Check that your code is on GitHub and looks correct.

---

## Step 3: Create a Replit Project

### 3.1 On Replit.com
1. Click "Create" → "New Replit"
2. Choose "Import from GitHub"
3. Paste your GitHub URL: `https://github.com/YOUR_USERNAME/civicduty`
4. Name it `civicduty`
5. Click "Import"

Replit will clone your repo and set up the workspace.

### 3.2 Wait for initial setup
Replit will detect it's a Node.js monorepo and start installing dependencies.

---

## Step 4: Configure Your Replit Project

### 4.1 Set up environment variables
1. In Replit, click the padlock icon (Secrets) in the left sidebar
2. Add your environment variables:

**For the API (`apps/api/.env`):**
- `DATABASE_URL` - Your database connection string
- `NEXTAUTH_SECRET` - Your auth secret
- `NEXTAUTH_URL` - Should be `https://YOUR_REPLIT_URL.replit.dev`
- Any other API secrets

**For Mobile (`apps/mobile/.env`):**
- `EXPO_PUBLIC_API_URL` - Should be `https://YOUR_REPLIT_URL.replit.dev/api`
- Any other mobile config

### 4.2 Get your Replit URL
Once set up, Replit will give you a URL like `https://civicduty.YOUR_USERNAME.replit.dev`

---

## Step 5: Set Up the Database

Replit includes PostgreSQL by default.

### 5.1 Create a PostgreSQL database
1. In Replit, click "Tools" (wrench icon) → "Database"
2. Create a new PostgreSQL database
3. Copy the connection string provided

### 5.2 Add to secrets
Add this as `DATABASE_URL` in your Replit secrets (Step 4.1)

### 5.3 Run Prisma migrations
In the Replit shell:

```bash
cd apps/api
npx prisma migrate deploy
```

---

## Step 6: Start Your Services

### 6.1 In the Replit terminal
Navigate to project root and run:

**Option A: Run both services**
```bash
npm run dev
```
(This uses your turbo.json setup to start both api and mobile)

**Option B: Run just the API**
```bash
cd apps/api
npm run dev
```

The API should start on a Replit-hosted URL.

### 6.2 For the mobile app
The React Native/Expo app works differently on Replit:
- You can develop the code there
- To test: Use Expo Go app on your phone, or build locally

---

## Step 7: Configure for Production-Ready Replit

### 7.1 Create a .replit file (optional but helpful)
In your project root, create `.replit`:

```toml
run = "npm install && npm run dev"
entrypoint = "apps/api/package.json"
```

### 7.2 Set up a Replit Deployment
1. In Replit, click "Deploy"
2. Follow prompts to deploy your app
3. This gives you a permanent URL and always-on hosting

---

## Step 8: Keep Local and Replit in Sync

Going forward, to keep both in sync:

1. **Make changes locally** → Test → Push to GitHub
2. **In Replit**, pull the changes:
   ```bash
   git pull origin main
   npm install  # if dependencies changed
   npm run dev
   ```

Or set up Replit to auto-pull from GitHub:
- In Replit workspace settings, enable "GitHub Auto-Import"

---

## Troubleshooting

### Dependencies not installing?
```bash
rm -rf node_modules apps/*/node_modules
npm install
```

### Database connection errors?
- Verify `DATABASE_URL` is set in Replit secrets
- Make sure it includes the Replit PostgreSQL connection string

### Mobile app preview not showing?
- The mobile app requires Expo Go for testing (not hosted like the API)
- You can test locally with `npx expo start` or on Replit with Expo Go

### Can't push to GitHub?
- Generate a Personal Access Token on GitHub
- Use it instead of your password in the git command

---

## Next Steps

Once everything is running on Replit:
1. Continue development in Replit or locally (sync via GitHub)
2. Test API endpoints on the Replit URL
3. Use Expo Go to test mobile changes
4. Deploy when ready to production

Happy coding! 🚀
