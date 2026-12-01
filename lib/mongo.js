import { MongoClient } from 'mongodb';

const g = globalThis;
export async function db() {
  if (!g._ehMongo) {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
    g._ehMongo = new MongoClient(process.env.MONGODB_URI).connect().then(async (c) => {
      const d = c.db(process.env.MONGODB_DB || 'ehtesaab');
      await Promise.all([
        d.collection('users').createIndex({ email: 1 }, { unique: true }),
        d.collection('days').createIndex({ uid: 1, date: 1 }, { unique: true }),
        d.collection('store').createIndex({ uid: 1, key: 1 }, { unique: true }),
        d.collection('push').createIndex({ endpoint: 1 }, { unique: true }),
        d.collection('messages').createIndex({ uid: 1, read: 1 }),
      ]).catch(() => {});
      return d;
    });
  }
  return g._ehMongo;
}
