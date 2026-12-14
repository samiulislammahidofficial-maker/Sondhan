# সন্ধান (Sondhan)

Public Profile Research, Anti-Scam Verification, and Digital Footprint Self-Audit — built on a 100% free-tier stack (Vercel Hobby + Serverless Functions, Firebase Spark, Cloudflare Turnstile, Serper.dev, and Google AI Studio Gemini).

## Run Locally (Works Immediately in Demo Mode)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. With an empty `.env`, the app runs in demo mode so you can test Quick Search, Multi-Clue Builder, Candidate Picker, Guest Limit, Sign-In, CV Dossier, PDF Print, and Opt-Out right away.

## Connect Your Free API Keys

Copy `.env.example` to `.env` and paste your free keys:

1. **Firebase Spark (Auth + Firestore — Free, no credit card)**
   - Go to [console.firebase.google.com](https://console.firebase.google.com/) → Create project → Enable **Authentication** (Google + Email/Password) and **Firestore Database**.
   - **Web App keys:** Project Settings → Your apps → Web (`</>`) → copy `apiKey`, `authDomain`, `projectId`, `appId` into `VITE_FIREBASE_*`.
   - **Admin SDK keys:** Project Settings → Service accounts → Generate new private key → copy `project_id`, `client_email`, `private_key` into `FIREBASE_*`.
   - Deploy `firestore.rules` in Firestore → Rules.
2. **Serper.dev (Google Search API — 2,500 free queries)**
   - Sign up at [serper.dev](https://serper.dev/) → copy your API key into `SERPER_API_KEY`.
3. **Google AI Studio (Gemini Free Tier)**
   - Go to [aistudio.google.com](https://aistudio.google.com/) → Get API key → paste into `GEMINI_API_KEY`.
4. **Cloudflare Turnstile (Free invisible bot protection)**
   - Go to [dash.cloudflare.com](https://dash.cloudflare.com/) → Turnstile → Add Widget (Invisible) → paste Site Key into `VITE_TURNSTILE_SITE_KEY` and Secret Key into `TURNSTILE_SECRET_KEY`.
5. **IP Salt:** Set `IP_HASH_SALT` to any long random string.

## Deploy to Vercel (Free Hobby Plan)

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new), import your repository, and paste your `.env` variables under **Environment Variables**.
3. Click **Deploy**. Vercel automatically builds the Vite frontend and deploys `/api/*.js` as Serverless Functions.
