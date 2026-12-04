const express = require('express');
const db = require('./database');

const app = express();

const PORT = Number(process.env.NODE_DOCKER_PORT);

app.get('/health', async (req, res) => {
    try {
        await db.one('SELECT 1 AS result');

        res.status(200).json({
            status: 'ok',
            database: 'connected'
        });
    } catch (error) {
        res.status(503).json({
            error: 'Database unavailable'
        });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
});