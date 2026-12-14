'use strict';
const path = require('path');
const express = require('express');
const { ObjectId } = require('mongodb');
const { validateEntry } = require('./validate');
const pkg = require('../package.json');

// `db` is a mongodb Db (or null in tests). `ping` checks connectivity.
function createApp(db) {
  const app = express();
  const entries = () => db.collection('entries');
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/health', async (req, res) => {
    let database = 'disconnected';
    try { if (db) { await db.command({ ping: 1 }); database = 'connected'; } } catch (e) { /* stays disconnected */ }
    res.status(database === 'connected' ? 200 : 503).json({ status: database === 'connected' ? 'ok' : 'degraded', database, uptime: Math.round(process.uptime()) });
  });

  app.get('/api/info', (req, res) => res.json({
    name: "Arnav's Lab Logbook", version: pkg.version, student: 'Arnav Narula', course: 'MCA', rollNo: '2547115', node: process.version
  }));

  app.get('/api/entries', async (req, res, next) => {
    try { res.json(await entries().find().sort({ createdAt: -1 }).toArray()); } catch (e) { next(e); }
  });

  app.post('/api/entries', async (req, res, next) => {
    const v = validateEntry(req.body);
    if (!v.ok) return res.status(400).json({ error: v.error });
    try {
      const doc = { ...v.value, done: false, createdAt: new Date() };
      const r = await entries().insertOne(doc);
      res.status(201).json({ ...doc, _id: r.insertedId });
    } catch (e) { next(e); }
  });

  app.patch('/api/entries/:id', async (req, res, next) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'invalid id' });
    if (typeof req.body.done !== 'boolean') return res.status(400).json({ error: 'done must be a boolean' });
    try {
      const r = await entries().findOneAndUpdate({ _id: new ObjectId(req.params.id) }, { $set: { done: req.body.done } }, { returnDocument: 'after' });
      if (!r) return res.status(404).json({ error: 'not found' });
      res.json(r);
    } catch (e) { next(e); }
  });

  app.delete('/api/entries/:id', async (req, res, next) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'invalid id' });
    try {
      const r = await entries().deleteOne({ _id: new ObjectId(req.params.id) });
      if (!r.deletedCount) return res.status(404).json({ error: 'not found' });
      res.status(204).end();
    } catch (e) { next(e); }
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error(err.message);
    res.status(err.type === 'entity.parse.failed' ? 400 : 500).json({ error: err.type === 'entity.parse.failed' ? 'invalid JSON' : 'internal error' });
  });
  return app;
}

module.exports = { createApp };
