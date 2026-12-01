import * as wp from 'web-push';
const webpush = wp.default || wp;

let ready = false;
function init() {
  if (ready) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails('mailto:' + (process.env.ADMIN_EMAIL || 'admin@example.com'), pub, priv);
  ready = true;
  return true;
}
// Returns number of devices notified. Expired subscriptions are removed.
export async function pushTo(d, uids, payload) {
  if (!uids.length || !init()) return 0;
  const subs = await d.collection('push').find({ uid: { $in: uids } }).toArray();
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload)); sent++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await d.collection('push').deleteOne({ _id: s._id }); }
  }));
  return sent;
}
