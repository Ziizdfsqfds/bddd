const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Dossiers
const DATA_DIR = path.join(__dirname, 'data');
const BDD_FILE = path.join(DATA_DIR, 'bdd.json');
const META_FILE = path.join(DATA_DIR, 'files_meta.json');
const HISTO_FILE = path.join(DATA_DIR, 'historique.json');
const CONN_FILE = path.join(DATA_DIR, 'connexions.json');

function initDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  [BDD_FILE, META_FILE, HISTO_FILE, CONN_FILE].forEach(f => { if (!fs.existsSync(f)) fs.writeFileSync(f, '[]'); });
}
initDirs();

function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch(e) { return []; } }
function writeJson(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8'); }


app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── FICHIERS ───────────────────────────────────────────
app.get('/api/files', (req, res) => {
  try { res.json(readJson(META_FILE)); } catch(e) { res.status(500).json({ error: e.message }); }
});

// Fichiers Mega (JSON)
app.post('/api/files', (req, res) => {
  try {
    const meta = readJson(META_FILE);
    const entry = {
      id: Date.now().toString(),
      name: req.body.name || 'Sans nom',
      size: req.body.size || '—',
      addedBy: req.body.addedBy || '',
      date: new Date().toLocaleDateString('fr-FR'),
      textContent: req.body.textContent || null,
      isJson: req.body.isJson || false
    };
    meta.unshift(entry);
    writeJson(META_FILE, meta);
    res.json(entry);
  } catch(e) { res.status(500).json({ error: e.message }); }
});



app.delete('/api/files/:id', (req, res) => {
  try {
    let meta = readJson(META_FILE);
    meta = meta.filter(f => f.id !== req.params.id);
    writeJson(META_FILE, meta);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─── BDD ────────────────────────────────────────────────
app.get('/api/bdd', (req, res) => { try { res.json(readJson(BDD_FILE)); } catch(e) { res.status(500).json({ error: e.message }); } });

app.post('/api/bdd', (req, res) => {
  try {
    const bdd = readJson(BDD_FILE);
    const entry = { id: Date.now().toString(), ...req.body, added: new Date().toLocaleDateString('fr-FR') };
    bdd.unshift(entry);
    writeJson(BDD_FILE, bdd);
    res.json(entry);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/bdd/:id', (req, res) => {
  try {
    let bdd = readJson(BDD_FILE);
    bdd = bdd.filter(e => e.id !== req.params.id);
    writeJson(BDD_FILE, bdd);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─── HISTORIQUE ─────────────────────────────────────────
app.get('/api/historique', (req, res) => { try { res.json(readJson(HISTO_FILE)); } catch(e) { res.status(500).json({ error: e.message }); } });

app.post('/api/historique', (req, res) => {
  try {
    const h = readJson(HISTO_FILE);
    const entry = { id: Date.now().toString(), ...req.body };
    h.unshift(entry);
    if (h.length > 500) h.pop();
    writeJson(HISTO_FILE, h);
    res.json(entry);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/historique', (req, res) => {
  try { writeJson(HISTO_FILE, []); res.json({ ok: true }); } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─── CONNEXIONS ─────────────────────────────────────────
app.get('/api/connexions', (req, res) => { try { res.json(readJson(CONN_FILE)); } catch(e) { res.status(500).json({ error: e.message }); } });

app.post('/api/connexions', (req, res) => {
  try {
    const conn = readJson(CONN_FILE);
    const { user, online, lastSeen } = req.body;
    const idx = conn.findIndex(c => c.user === user);
    const entry = { user, date: new Date().toLocaleDateString('fr-FR'), time: new Date().toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'}), timestamp: Date.now(), online: online !== false, lastSeen: lastSeen || null };
    if (idx !== -1) conn[idx] = entry;
    else conn.push(entry);
    writeJson(CONN_FILE, conn);
    res.json(entry);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`✅ Panel démarré sur le port ${PORT}`));
