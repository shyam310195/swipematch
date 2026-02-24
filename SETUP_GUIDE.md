# 🚀 SwipeMatch — Complete Setup & Deployment Guide

This guide walks you through every single step, from zero to a live app on the internet.
No prior experience needed. Estimated total time: **1–2 hours**.

---

## 📋 OVERVIEW: What You'll Do

```
Step 1 → Install tools on your computer (Node.js, VS Code)
Step 2 → Set up Supabase (your database + real-time backend)
Step 3 → Set up TMDB (free movie data)
Step 4 → Set up Google Places (restaurant data by location)
Step 5 → Connect everything with your secret keys
Step 6 → Test locally on your computer
Step 7 → Deploy Supabase Edge Functions
Step 8 → Deploy to Vercel (make it live on the internet)
Step 9 → (Optional) Connect a custom domain
```

---

## STEP 1 — Install Tools on Your Computer

### 1a. Install Node.js
Node.js lets you run JavaScript on your computer (needed to run the app).

1. Go to: **https://nodejs.org**
2. Click the big green button that says **"LTS"** (Long Term Support)
3. Download and run the installer
4. Click Next → Next → Install (accept all defaults)
5. ✅ Verify it worked: open Terminal (Mac) or Command Prompt (Windows) and type:
   ```
   node --version
   ```
   You should see something like `v20.11.0`

### 1b. Install VS Code (code editor)
1. Go to: **https://code.visualstudio.com**
2. Download for your operating system
3. Install it (drag to Applications on Mac, run installer on Windows)

### 1c. How to open Terminal
- **Mac**: Press `Cmd + Space`, type "Terminal", press Enter
- **Windows**: Press `Windows key`, type "cmd", right-click → "Run as administrator"

---

## STEP 2 — Set Up Supabase (Database + Real-Time)

Supabase is your backend. It stores votes, sessions, matches, and handles real-time sync between users.

### 2a. Create a Supabase Account
1. Go to: **https://supabase.com**
2. Click **"Start your project"**
3. Sign up with GitHub (easiest) or email
4. Verify your email if prompted

### 2b. Create a New Project
1. Once logged in, click **"New Project"**
2. Fill in:
   - **Organization**: your name (or create one)
   - **Name**: `swipematch`
   - **Database Password**: click "Generate a password" → save it somewhere safe
   - **Region**: pick the one closest to where your users will be
     - Singapore → Southeast Asia
     - US → US East or US West
3. Click **"Create new project"**
4. ⏳ Wait 1–2 minutes for it to set up

### 2c. Run the Database Schema
This creates all the tables your app needs.

1. In your Supabase project, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Open the file `supabase/schema.sql` from your SwipeMatch project folder
4. Copy ALL the contents and paste into the SQL editor
5. Click **"Run"** (or press Ctrl+Enter)
6. ✅ You should see "Success. No rows returned"

### 2d. Get Your API Keys
1. In the left sidebar, click **"Settings"** (gear icon at the bottom)
2. Click **"API"**
3. You'll see two things you need — copy them to a safe place:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon public key** — a long string starting with `eyJ...`

---

## STEP 3 — Set Up TMDB (Free Movie Data)

TMDB gives you real, up-to-date movie data for free.

### 3a. Create TMDB Account
1. Go to: **https://www.themoviedb.org/signup**
2. Fill in username, email, password
3. Verify your email (check spam folder)

### 3b. Get Your API Key
1. Log in, then click your profile picture → **"Settings"**
2. In the left menu, click **"API"**
3. Click **"Create"** under "API Key (v3 auth)"
4. Select **"Developer"**
5. Fill in the form:
   - Application Name: `SwipeMatch`
   - Application URL: `http://localhost:3000` (you can update this later)
   - Summary: `A swipe-based decision making app`
6. Click **"Submit"**
7. Copy your **API Key (v3 auth)** — it's a 32-character string

---

## STEP 4 — Set Up Google Places (Restaurant Locations)

Google Places shows restaurants near the user's real location.

### 4a. Create a Google Account (if you don't have one)
Go to **https://accounts.google.com**

### 4b. Create a Google Cloud Project
1. Go to: **https://console.cloud.google.com**
2. If prompted, agree to terms of service
3. At the top, click the project dropdown → **"New Project"**
4. Name it `SwipeMatch` → click **"Create"**

### 4c. Enable Billing (Required — but you get $200 free/month)
Google requires a credit card, but the free tier covers ~6,000 restaurant searches/month.

1. In the left menu, click **"Billing"**
2. Click **"Link a billing account"** → **"Create billing account"**
3. Enter your country and credit card details
4. ✅ You will NOT be charged unless you exceed the free tier

### 4d. Enable the Places API
1. In the search bar at the top, type **"Places API"**
2. Click **"Places API"** in the results
3. Click **"Enable"**

### 4e. Create an API Key
1. In the left menu, click **"APIs & Services"** → **"Credentials"**
2. Click **"+ Create Credentials"** → **"API Key"**
3. Copy your API key (long string starting with `AIza...`)
4. Click **"Restrict Key"** (important for security!):
   - Under "API Restrictions", select "Restrict key"
   - Check "Places API"
   - Click "Save"

---

## STEP 5 — Connect Your Keys to the App

### 5a. Open the project in VS Code
1. Open VS Code
2. Click **"File"** → **"Open Folder"**
3. Navigate to and select the `swipematch` folder
4. Click **"Open"**

### 5b. Create your .env file
This file stores your secret keys locally (it never gets uploaded to the internet).

1. In VS Code, right-click in the file panel → **"New File"**
2. Name it exactly: `.env`
3. Paste this content and fill in YOUR values:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

Replace with the values from Step 2d.

### 5c. Set secrets for Supabase Edge Functions
Edge Functions use a separate secret system (not .env). You'll set these in Step 7.

---

## STEP 6 — Test the App Locally

### 6a. Install the app dependencies
1. In VS Code, open the Terminal: **Terminal** menu → **"New Terminal"**
2. Type these commands one at a time, pressing Enter after each:

```bash
npm install
```

Wait for it to finish (may take 1–2 minutes).

### 6b. Start the app
```bash
npm run dev
```

You should see:
```
  ➜  Local:   http://localhost:3000/
```

### 6c. Open in browser
1. Go to **http://localhost:3000** in your browser
2. ✅ You should see the SwipeMatch app!

> **Note**: Without the Edge Functions deployed yet, the app will use fallback/demo data for restaurants and movies. That's fine for testing.

---

## STEP 7 — Deploy Supabase Edge Functions

Edge Functions run on Supabase's servers and securely call the Google/TMDB APIs with your keys hidden.

### 7a. Install Supabase CLI
In your VS Code terminal:

**Mac:**
```bash
brew install supabase/tap/supabase
```
If you don't have Homebrew: go to **https://brew.sh** and follow the one-line install.

**Windows:**
Download the installer from: **https://github.com/supabase/cli/releases** → latest → `supabase_windows_amd64.msi`

### 7b. Log in to Supabase CLI
```bash
supabase login
```
This opens your browser. Click "Authorize".

### 7c. Link your project
Get your Project ID from Supabase dashboard → Settings → General.

```bash
supabase link --project-ref YOUR_PROJECT_ID
```
Replace `YOUR_PROJECT_ID` with the ID from your Supabase dashboard URL
(it's the part after `https://supabase.com/dashboard/project/`)

### 7d. Set your secret API keys
These store your keys on Supabase's servers (never in your code):

```bash
supabase secrets set GOOGLE_PLACES_KEY=your_google_key_here
supabase secrets set TMDB_API_KEY=your_tmdb_key_here
```

### 7e. Deploy the Edge Functions
```bash
supabase functions deploy get-restaurants
supabase functions deploy get-movies
```

✅ You should see "Deployed Function get-restaurants" and "Deployed Function get-movies"

---

## STEP 8 — Deploy to Vercel (Make It Live on the Internet)

Vercel hosts your app for free and gives you a public URL.

### 8a. Create a GitHub account (if you don't have one)
Go to **https://github.com/signup**

### 8b. Create a Vercel account
1. Go to: **https://vercel.com**
2. Click **"Sign Up"**
3. Choose **"Continue with GitHub"** (easiest)
4. Authorize Vercel to access GitHub

### 8c. Put your code on GitHub

In your VS Code terminal:

```bash
# Initialize git in your project
git init
git add .
git commit -m "Initial SwipeMatch commit"
```

Then:
1. Go to **https://github.com/new**
2. Repository name: `swipematch`
3. Keep it **Public** (or Private if you prefer)
4. Click **"Create repository"**
5. GitHub will show you some commands. Run the ones under "push an existing repository":

```bash
git remote add origin https://github.com/YOUR_USERNAME/swipematch.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

### 8d. Deploy on Vercel
1. Go to **https://vercel.com/dashboard**
2. Click **"Add New..."** → **"Project"**
3. Find your `swipematch` repository and click **"Import"**
4. Framework Preset: **Vite** (should auto-detect)
5. Click **"Environment Variables"** and add:
   - `VITE_SUPABASE_URL` = your Supabase URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
6. Click **"Deploy"**

⏳ Wait ~1 minute.

✅ Vercel gives you a live URL like: `https://swipematch-yourname.vercel.app`

**Your app is now live on the internet!** Share this URL with anyone.

---

## STEP 9 — (Optional) Connect a Custom Domain

Want `swipematch.com` instead of `swipematch-yourname.vercel.app`?

### 9a. Buy a domain
Options (prices per year):
- **Namecheap**: https://namecheap.com (~$10-15/yr)
- **Google Domains**: https://domains.google (~$12/yr)
- **Cloudflare**: https://cloudflare.com/products/registrar (~$9/yr, cheapest)

### 9b. Connect to Vercel
1. In Vercel → your project → **"Settings"** → **"Domains"**
2. Type your domain name → click **"Add"**
3. Vercel shows you DNS records to add
4. Log in to wherever you bought your domain → DNS settings
5. Add the records Vercel shows you (usually an A record and CNAME)
6. Wait up to 24 hours for it to propagate

---

## 🔄 How to Update Your App Later

When you make changes to the code:

```bash
git add .
git commit -m "describe your changes"
git push
```

Vercel automatically detects the push and re-deploys in ~1 minute. Your live URL stays the same.

---

## 💰 Cost Summary

| Service | What It's For | Free Tier | Cost After Free Tier |
|---------|--------------|-----------|---------------------|
| Supabase | Database, real-time | 500MB, 2GB bandwidth | $25/mo |
| TMDB | Movie data | Unlimited | Always free |
| Google Places | Restaurant locations | $200 credit/mo (~6K searches) | ~$17/1000 calls |
| Vercel | Hosting | 100GB bandwidth, unlimited projects | $20/mo |
| GitHub | Code storage | Unlimited public repos | Always free |

**For most apps just starting out, everything is free for months.**

---

## 🆘 Common Problems & Fixes

**"npm: command not found"**
→ Node.js didn't install correctly. Restart your computer and try again.

**"Cannot find module" error**
→ Run `npm install` again in your project folder.

**App loads but shows demo data, not real restaurants**
→ Edge Functions haven't been deployed yet (Step 7), or your Google key isn't set.

**"Session not found" when joining**
→ Supabase isn't connected. Check your `.env` file has the correct URL and key.

**Vercel deploy fails**
→ Check the build logs in Vercel. Most common fix: make sure all environment variables are set in Vercel's settings panel.

**Google Places returns no results**
→ Make sure billing is enabled on Google Cloud. The API won't work without it even in the free tier.

---

## 📞 Getting Help

- **Supabase docs**: https://supabase.com/docs
- **Vercel docs**: https://vercel.com/docs
- **TMDB docs**: https://developer.themoviedb.org/docs
- **Google Places docs**: https://developers.google.com/maps/documentation/places/web-service
