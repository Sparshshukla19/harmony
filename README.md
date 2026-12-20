# Harmony: hybrid music streaming PWA

```
harmony/
├── backend/    Express + MongoDB API
└── frontend/   React + Vite + Tailwind PWA
```

## Backend quick start

Requirements: Node 18.17+, a running MongoDB, a YouTube Data API v3 key.

```bash
cd backend
cp .env.example .env      # then edit JWT_SECRET, YOUTUBE_API_KEY, CORS_ORIGINS
npm install
npm run dev               # http://localhost:5000/api/health
```

For phone access add your PC's LAN IP / Tailscale hostname to `CORS_ORIGINS`.


## Frontend quick start

```bash
cd frontend
cp .env.example .env      # optional: if omitted, the API is assumed at <this host>:5000
npm install
npm run dev               # http://localhost:5173  (also listens on your LAN IP)
```

Open `http://<your-pc-lan-ip>:5173` on your phone (same Wi-Fi). Add that origin to
`CORS_ORIGINS` in `backend/.env` and restart the API.

### Installing as a PWA on your phone

Service workers and "Add to Home Screen" need **HTTPS** (plain `http://192.168.x.x` won't
install). Easiest path with Tailscale:

```bash
cd frontend && npm run build && npm run preview      # serves dist on :4173
tailscale serve --bg --https=443 http://localhost:4173   # frontend
tailscale serve --bg --https=8443 http://localhost:5000  # API
```

Then set `VITE_API_URL=https://<machine>.<tailnet>.ts.net:8443/api` and
`VITE_MEDIA_BASE_URL=https://<machine>.<tailnet>.ts.net:8443`, rebuild, and add
`https://<machine>.<tailnet>.ts.net` to the backend's `CORS_ORIGINS`.
The service worker is only registered in production builds (`npm run build`).

### How playback works

`PlayerContext` owns one `<audio>` element and one `YT.Player`:

- `upload` tracks play through `<audio>` from `/api/tracks/:id/stream?token=...` (HTTP Range, seeking works).
- `youtube` tracks play through the IFrame API in a **visible** player (`playsinline: 1`, never
  smaller than 200x200): large in Now Playing, a 200x200 floating card above the mini-player otherwise.
- Embed-blocked videos (errors 101/150, plus 100/2/5) show a toast and auto-skip to the next track.
- A play is logged to history after 3 s on a track (so rapid skipping doesn't spam it);
  progress is saved on pause, track change, end, and when the page is hidden.

## API reference (all routes under `/api`, Bearer auth unless noted)

| Method | Route | Who | Notes |
|---|---|---|---|
| POST | `/auth/signup` | public | `{username,email,password,role:"user"\|"creator"}` |
| POST | `/auth/login` | public | `{email,password}` |
| GET | `/auth/me` | any | |
| POST | `/auth/stream-token` | any | 6h token for `<audio src="...stream?token=">` |
| GET | `/tracks?q=&page=&limit=` | any | browse uploads |
| GET | `/tracks/mine` | creator | |
| POST | `/tracks` | creator | multipart: `audio`, `cover?`, `title`, `artist` |
| GET | `/tracks/:id` | any | |
| PATCH | `/tracks/:id` | creator (owner) | multipart: `title?`, `artist?`, `cover?` |
| DELETE | `/tracks/:id` | creator (owner) | also cleans favourites/playlists/history |
| GET | `/tracks/:id/stream` | any (Bearer or `?token=`) | HTTP Range (206) |
| GET | `/tracks/:id/cover` | public | |
| GET | `/youtube/search?q=` | any | cached 6h in MongoDB |
| POST | `/youtube/resolve` | any | `{youtubeVideoId,...}` -> shared Track doc |
| GET | `/favourites` | any | Liked Songs |
| GET | `/favourites/ids` | any | ids for heart icons |
| POST | `/favourites/toggle` | any | `{trackId}` or `{youtube:{...}}`, optional `liked` |
| GET/POST | `/playlists` | any | |
| GET/PATCH/DELETE | `/playlists/:id` | owner | |
| POST | `/playlists/:id/tracks` | owner | `{trackId}` or `{youtube:{...}}` |
| DELETE | `/playlists/:id/tracks/:trackId` | owner | |
| POST | `/history` | any | log play start (30s same-track dedupe) |
| PATCH | `/history/:id` | owner | `{progressSec?,completed?}` |
| GET | `/history/recent` | any | deduplicated |
| GET/DELETE | `/history` | any | full list / clear |

Anywhere a track is referenced you can send either `{ "trackId": "<id>" }` or
`{ "youtube": { "youtubeVideoId": "...", "title": "...", ... } }`.

## Smoke test

```bash
curl -s localhost:5000/api/auth/signup -H 'Content-Type: application/json' \
  -d '{"username":"me","email":"me@x.com","password":"password123","role":"creator"}'

curl -s -X POST localhost:5000/api/tracks -H "Authorization: Bearer $TOKEN" \
  -F title="Demo" -F artist="Me" -F audio=@song.mp3

curl -s -H "Authorization: Bearer $TOKEN" -H "Range: bytes=0-99" -D - -o /dev/null \
  localhost:5000/api/tracks/<id>/stream     # expect 206 + Content-Range
```

## Swapping storage to Cloudinary/S3

Write `storage/s3Driver.js` implementing `init / save / stat / createReadStream / remove`
(see the contract comment in `localDriver.js`) and export it from `storage/index.js`.
