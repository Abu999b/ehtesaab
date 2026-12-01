# Ehtesaab (احتساب)

Daily self-accountability app. Next.js + MongoDB. Works as a website and installs on a phone as an app (PWA).

## Deploy (free)
1. **MongoDB Atlas** (free M0 cluster): create a database user, allow network access `0.0.0.0/0`, copy the connection string.
2. Push this folder to a GitHub repo.
3. **Vercel**: Import the repo and add these Environment Variables:
   - `MONGODB_URI` – your Atlas connection string
   - `JWT_SECRET` – a long random string
   - `ADMIN_EMAIL` – the email that becomes the Admin
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` – run `npx web-push generate-vapid-keys` once and paste both
   - `CRON_SECRET` – any long random string (protects the 9 PM reminder job)
   - `APP_TZ` – your time zone, e.g. `Asia/Kolkata`
4. Deploy. Then **register the admin account first**, using exactly `ADMIN_EMAIL`. Everyone else who registers is a normal user.

## Install on a phone
- Android (Chrome): menu → *Install app*.
- iPhone (Safari): Share → *Add to Home Screen*.

## Roles
- **User**: sees and edits only their own data.
- **Admin**: sees every user's data but is read-only. This is enforced on the server (write endpoints reject admins).

## Run locally
```
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

## Notes
- Daily score (out of 100): Salah 35, Qur'an 15, Sleep 15, Mutalla 10, Exercise 10, Career 5, Reflection 5, Time saved 5.
- Reminders fire while the app is open or running in the background. Notifications when the app is fully closed need a push server, which is not included.
- Weeks run Monday to Sunday.

## 9 PM reminder
`vercel.json` runs `/api/cron` daily at 15:30 UTC (= 9:00 PM IST). Edit the schedule for your time zone.
Vercel's free plan runs daily crons within the chosen hour, not to the minute. For exact timing, create a free job on cron-job.org that calls
`https://YOUR-SITE/api/cron?secret=CRON_SECRET` at 21:00, and remove `vercel.json`.
Only users who have not submitted that day are notified.

## Streaks, badges, leaderboard
- Users tap **Submit today's Ehtesaab** on the dashboard (today or the last 2 days).
- Streak = consecutive submitted days. Badges at 30, 100, 180, 365, 500, 730 and 1000 days (edit `BADGES` in `lib/score.js`).
- Points = sum of daily scores on submitted days + badge points.
- iPhone: push works only after *Add to Home Screen* (iOS 16.4+).
