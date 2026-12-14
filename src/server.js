'use strict';
const { MongoClient } = require('mongodb');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.MONGO_DB || 'labLogbook';

async function main() {
  const client = new MongoClient(URI, { serverSelectionTimeoutMS: 5000 });
  for (let i = 1; ; i++) { // wait for Mongo, retry a few times
    try { await client.connect(); break; } catch (e) {
      if (i >= 10) throw e;
      console.log(`MongoDB not ready (attempt ${i}), retrying...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  const db = client.db(DB_NAME);
  const server = createApp(db).listen(PORT, () => console.log(`Lab Logbook listening on ${PORT}`));
  const stop = () => server.close(() => client.close().then(() => process.exit(0)));
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
