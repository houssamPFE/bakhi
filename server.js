const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.json');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// In-memory set of IPs that have already signed (resets on server restart)
const signedIPs = new Set();

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ signatures: 0, goal: 10000 }));
}

function getStats() {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
}

function saveStats(stats) {
    fs.writeFileSync(DB_FILE, JSON.stringify(stats, null, 2));
}

app.get('/api/stats', (req, res) => {
    try {
        const stats = getStats();
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read stats' });
    }
});

app.post('/api/sign', (req, res) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;

    if (signedIPs.has(ip)) {
        return res.status(429).json({ error: 'Already signed from this IP' });
    }

    try {
        const stats = getStats();
        stats.signatures += 1;
        saveStats(stats);
        signedIPs.add(ip);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: 'Failed to save signature' });
    }
});

app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
