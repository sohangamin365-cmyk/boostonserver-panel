require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.API_KEY;

// --- Middleware Setup ---
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const apiKeyAuth = (req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  const userApiKey = req.headers['x-api-key'];
  if (!userApiKey) return res.status(401).json({ error: 'API key is missing.' });
  if (userApiKey !== API_KEY) return res.status(403).json({ error: 'Invalid API key.' });
  next();
};
app.use(apiKeyAuth);

// --- Helper Functions ---
const resolveSecurePath = (requestedPath) => {
    const baseDir = path.resolve('C:\\Users\\boost\\OneDrive\\Desktop');
    if (!requestedPath) return null;
    const targetPath = path.resolve(path.join(baseDir, requestedPath));
    if (!targetPath.startsWith(baseDir)) return null;
    return targetPath;
}

// --- API Routes ---

app.get('/api/stats', (req, res) => {
  res.json({ diskUsage: { used: 2.5, total: 10 }, bandwidth: { used: 15, total: 100 }, databases: { used: 3, total: 5 }, domains: { used: 2, total: 2 }, emailAccounts: { used: 5, total: 10 } });
});

app.get('/api/files/list', (req, res) => {
  const requestedPath = req.query.p || '.';
  const targetPath = resolveSecurePath(requestedPath);
  if (!targetPath) return res.status(403).json({ error: 'Access denied.' });

  fs.readdir(targetPath, { withFileTypes: true }, (err, dirents) => {
    if (err) return res.status(500).json({ error: 'Failed to read directory.', details: err.message });
    const files = dirents.map(dirent => ({ name: dirent.name, isDirectory: dirent.isDirectory() }));
    res.json({ path: requestedPath, files });
  });
});

app.get('/api/files/content', (req, res) => {
    const targetPath = resolveSecurePath(req.query.p);
    if (!targetPath) return res.status(403).json({ error: 'Access denied.' });
    fs.readFile(targetPath, 'utf8', (err, data) => {
        if (err) return res.status(500).json({ error: 'Failed to read file.', details: err.message });
        res.json({ path: req.query.p, content: data });
    });
});

app.post('/api/files/save', (req, res) => {
    const { content } = req.body;
    const targetPath = resolveSecurePath(req.query.p);
    if (!targetPath) return res.status(403).json({ error: 'Access denied.' });
    if (typeof content !== 'string') return res.status(400).json({ error: 'Invalid content.' });
    fs.writeFile(targetPath, content, 'utf8', (err) => {
        if (err) return res.status(500).json({ error: 'Failed to save file.', details: err.message });
        res.json({ success: true, message: `File saved: ${req.query.p}` });
    });
});

app.delete('/api/files/delete', (req, res) => {
    const targetPath = resolveSecurePath(req.query.p);
    if (!targetPath) return res.status(403).json({ error: 'Access denied.' });
    fs.rm(targetPath, { recursive: true, force: true }, (err) => {
        if (err) return res.status(500).json({ error: 'Failed to delete item.', details: err.message });
        res.json({ success: true, message: `Item deleted: ${req.query.p}` });
    });
});

// POST /api/files/create - Creates a file or folder
app.post('/api/files/create', (req, res) => {
    const { type } = req.body;
    const targetPath = resolveSecurePath(req.query.p);
    if (!targetPath) return res.status(403).json({ error: 'Access denied.' });

    if (type === 'folder') {
        fs.mkdir(targetPath, { recursive: true }, (err) => {
            if (err) return res.status(500).json({ error: 'Failed to create directory.', details: err.message });
            res.json({ success: true, message: `Directory created: ${req.query.p}` });
        });
    } else if (type === 'file') {
        fs.writeFile(targetPath, '', 'utf8', (err) => {
            if (err) return res.status(500).json({ error: 'Failed to create file.', details: err.message });
            res.json({ success: true, message: `File created: ${req.query.p}` });
        });
    } else {
        res.status(400).json({ error: "Invalid type specified. Must be 'file' or 'folder'." });
    }
});

// POST /api/files/rename - Renames a file or folder
app.post('/api/files/rename', (req, res) => {
    const { newName } = req.body;
    const oldPath = resolveSecurePath(req.query.p);
    if (!oldPath) return res.status(403).json({ error: 'Access denied (source).' });
    if (!newName || typeof newName !== 'string') return res.status(400).json({ error: 'Invalid new name.' });

    const newPath = path.join(path.dirname(oldPath), newName);
    // Security check on the new path as well
    if (!resolveSecurePath(newPath)) return res.status(403).json({ error: 'Access denied (destination).' });

    fs.rename(oldPath, newPath, (err) => {
        if (err) return res.status(500).json({ error: 'Failed to rename item.', details: err.message });
        res.json({ success: true, message: `Renamed to ${newName}` });
    });
});

// --- Server Start ---
app.listen(PORT, () => {
  console.log(`BoostonServer Panel Agent listening on port ${PORT}`);
  if (!API_KEY) console.error('FATAL ERROR: API_KEY is not defined.');
});