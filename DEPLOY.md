# Deploying Harmony for free

| Piece | Service | Notes |
|---|---|---|
| Database | MongoDB Atlas (free cluster) | 0.5 GB is plenty: audio files are NOT stored here |
| Audio + cover files | Cloudflare R2 (or any S3-compatible bucket) | Files can't live on a free web host's disk (it is wiped on restart) |
| Backend API | Render free web service | Sleeps after 15 min idle; first request after a nap takes ~1 min |
| Frontend | Netlify (or Cloudflare Pages) | Static site, HTTPS included, so the PWA is installable |

Free-tier terms change. Re-check each provider's pricing page before relying on them.

---

## 0. Put the code on GitHub

```bash
cd harmony
git init
git add .
git commit -m "Harmony"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/harmony.git
git branch -M main
git push -u origin main
```
`.gitignore` already keeps `.env` files and `node_modules` out. Never commit secrets.

## 1. MongoDB Atlas

1. Create a free account at mongodb.com/atlas and create a **free** cluster.
2. **Database Access** -> add a database user with a strong password (letters and digits only avoids URL-encoding headaches).
3. **Network Access** -> add `0.0.0.0/0` (allow from anywhere). Free hosts don't give you a fixed IP, so this is the usual approach; the strong password is your protection.
4. **Connect -> Drivers** -> copy the connection string. Replace `<password>` and add the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/harmony?retryWrites=true&w=majority`

## 2. File storage (Cloudflare R2)

1. In the Cloudflare dashboard open **R2 Object Storage**. Cloudflare may ask you to add a payment method as verification before you can create a bucket; the free allowance (10 GB) still applies, and egress is free.
2. **Create bucket**, e.g. `harmony-media`. Leave it **private**. The API serves files to logged-in users.
3. **Manage API tokens -> Create API token** with **Object Read & Write**, limited to that bucket.
4. Copy the **Access Key ID**, **Secret Access Key** and the S3 endpoint `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.

Prefer not to add a card? Any S3-compatible bucket works. Use the same five `S3_*` variables.

## 3. YouTube API key

Google Cloud Console -> enable **YouTube Data API v3** -> Credentials -> **Create API key** -> *Restrict key* -> API restrictions -> YouTube Data API v3 only. (IP restrictions aren't practical on free hosting.) The default daily quota is limited, so searches are cached for 6 hours and rate-limited.

## 4. Backend on Render

1. render.com -> **New -> Web Service** -> connect your GitHub repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
   - **Health Check Path:** `/api/health`
3. **Environment variables:**

| Key | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `NODE_ENV` | `production` |
| `TRUST_PROXY` | `1` |
| `MONGODB_URI` | your Atlas string |
| `JWT_SECRET` | 48+ random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CREATOR_INVITE_CODE` | any secret phrase; people need it to register as creators |
| `CORS_ORIGINS` | your frontend URL (set after step 5), e.g. `https://harmony-you.netlify.app` (no trailing slash) |
| `STORAGE_DRIVER` | `s3` |
| `S3_ENDPOINT` | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_BUCKET` | `harmony-media` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | from step 2 |
| `YOUTUBE_API_KEY` | from step 3 |

4. Deploy, then open `https://<your-service>.onrender.com/api/health`. You should see `{"ok":true,...}`.

## 5. Frontend on Netlify

1. netlify.com -> **Add new site -> Import from Git** -> pick the repo.
2. **Base directory:** `frontend` - **Build command:** `npm run build` - **Publish directory:** `frontend/dist`
3. **Environment variables** (they are baked in at build time):
   - `VITE_API_URL` = `https://<your-service>.onrender.com/api`
   - `VITE_MEDIA_BASE_URL` = `https://<your-service>.onrender.com`
4. Deploy. `public/_redirects` makes page refreshes on routes like `/library` work.
   (Cloudflare Pages: root directory `frontend`, build command `npm run build`, output `dist`.)
5. Copy the site URL into Render's `CORS_ORIGINS`, save (Render redeploys).

## 6. Test checklist

- [ ] Open the site, sign up as a **Listener**, log in
- [ ] Sign up a second account as **Creator** with your invite code
- [ ] Upload an MP3 with a cover, play it, drag the seek bar (Range requests)
- [ ] Search something, play a YouTube result, like it, add to a playlist
- [ ] On your phone: open the site -> browser menu -> **Add to Home Screen**

## 7. Free-tier behaviour to expect

- **Cold starts:** after 15 idle minutes the API sleeps. The app pings it on load and shows a "waking up" hint, but the first login can take up to a minute.
- **Optional keep-awake:** a free monitor (e.g. UptimeRobot) hitting `/api/health` every ~10 minutes keeps it up. One always-on free service fits within the monthly free hours, but check Render's current terms before relying on it.
- **Updates:** `git push` redeploys both Render and Netlify automatically.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| Browser console: CORS error | `CORS_ORIGINS` must exactly match the site URL (https, no trailing slash); redeploy the backend |
| "Cannot reach the server at ..." | Wrong `VITE_API_URL`, or the API is asleep. Open `/api/health`, then retry. Rebuild the frontend after changing env vars |
| Upload says "Access Denied" | R2 token needs Object Read & Write on that bucket; check `S3_*` values |
| Backend exits on boot | Read the Render logs; the message names the missing env var |
| Atlas connection timeout | Network Access must allow `0.0.0.0/0`; check the password in the URI |
| YouTube search 503 | Daily quota used up (resets daily) or key restricted to the wrong API |