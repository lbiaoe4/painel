const express = require('express');
const path = require('path');

const { openDb, DB_PATH } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const db = openDb();

app.use(express.json({ limit: '5mb' }));

// --- Static (front) ---
app.use(express.static(path.join(__dirname, 'public')));

// --- API ---
app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: DB_PATH });
});

// Exporta todas as chaves lbi_*
app.get('/api/kv/export', (req, res) => {
  db.all(
    `SELECT key, value FROM kv WHERE key LIKE 'lbi\\_%' ESCAPE '\\'`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const out = {};
      for (const r of rows) out[r.key] = r.value;
      res.json(out);
    }
  );
});

// Lê uma chave
app.get('/api/kv/:key', (req, res) => {
  const key = req.params.key;
  db.get(`SELECT key, value FROM kv WHERE key = ?`, [key], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'not_found' });
    res.json({ key: row.key, value: row.value });
  });
});

// Escreve uma chave
app.put('/api/kv/:key', (req, res) => {
  const key = req.params.key;
  const value = (req.body && typeof req.body.value === 'string') ? req.body.value : null;
  if (value === null) return res.status(400).json({ error: 'value_required' });

  db.run(
    `INSERT INTO kv(key, value, updated_at)
     VALUES(?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    [key, value],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ok: true });
    }
  );
});

// Deleta uma chave
app.delete('/api/kv/:key', (req, res) => {
  const key = req.params.key;
  db.run(`DELETE FROM kv WHERE key = ?`, [key], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true, deleted: this.changes });
  });
});

// Import em lote (substitui/mescla)
app.post('/api/kv/import', (req, res) => {
  const data = req.body;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'object_required' });

  const entries = Object.entries(data).filter(([k, v]) => k && typeof v === 'string');
  if (!entries.length) return res.status(400).json({ error: 'no_valid_entries' });

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    const stmt = db.prepare(
      `INSERT INTO kv(key, value, updated_at)
       VALUES(?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    );

    for (const [k, v] of entries) {
      stmt.run([k, v]);
    }

    stmt.finalize((err) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: err.message });
      }
      db.run('COMMIT');
      res.json({ ok: true, count: entries.length });
    });
  });
});

// Fallback: SPA simples (caso você use rotas futuramente)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`LBI Painel rodando em http://localhost:${PORT}`);
});
