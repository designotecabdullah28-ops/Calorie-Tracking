# Food Tracker – how to run

Two parts, both on this Mac:

| Folder | What it is |
|---|---|
| `server/` | API server (Express + Prisma) that saves to your Neon database. Password lives in `server/.env` (private). |
| `app/` | The Expo / React Native app (same UI as `tracker-site/index.html`). |

## Every time you want to use the app on your phone

1. Start the server (Terminal tab 1):

   ```bash
   cd "/Users/aqmac/Abdullah/Calorie Tracking App/server" && npm run dev
   ```

2. Start Expo (Terminal tab 2):

   ```bash
   cd "/Users/aqmac/Abdullah/Calorie Tracking App/app" && npx expo start --offline
   ```

3. Phone and Mac on the **same Wi‑Fi**. Scan the QR code Expo shows
   (iPhone: Camera app · Android: Expo Go → Scan QR code).

If macOS asks "Allow node to accept incoming connections?", click **Allow** — otherwise the phone can't reach the server.

## Good to know

- Changes appear instantly on the phone and are saved on the phone first, then sent to Neon.
  If the Mac/server is off, they wait and sync automatically next time ("changes waiting" line at the top).
- Backup: Menu → Settings → Show backup (copies everything). Backups from the old HTML version can be imported there too.
- Database changes: edit `server/prisma/schema.prisma`, then `npm run db:migrate` in `server/`.
- npm cache note: this Mac's default npm cache has permission problems. If `npm install` fails with EACCES,
  run it with `npm_config_cache=~/.npm-alt npm install` or fix it once with `sudo chown -R 501:20 ~/.npm`.
