const express = require('express');
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

const db = require('./database');
const linksRouter = require('./routes/links');

const app = express();

const PORT = Number(process.env.NODE_DOCKER_PORT);

const spec = YAML.parse(
    fs.readFileSync(
        path.join(__dirname, 'openapi.yaml'),
        'utf8'
    )
);

const parseJson = express.json();

app.use('/api/links', (req, res, next) => {
    if (req.method === 'POST' || req.method === 'PATCH') {
        if (!req.is('application/json')) {
            return res.status(400).json({
                error: 'Invalid JSON body'
            });
        }

        return parseJson(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    error: 'Invalid JSON body'
                });
            }

            next();
        });
    }

    next();
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
app.use('/api/links', linksRouter);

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

app.get('/r/:code', async (req, res) => {
    const link = await db.oneOrNone(
        `UPDATE links
         SET clicks = clicks + 1
         WHERE code = $1
         RETURNING original_url`,
        [req.params.code]
    );

    if (!link) {
        return res.status(404).json({
            error: 'Link not found'
        });
    }

    res.status(302)
        .location(link.original_url)
        .set('Cache-Control', 'no-store')
        .end();
});

app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.status === 400) {
        return res.status(400).json({
            error: error.message
        });
    }

    console.error(error.message);

    res.status(500).json({
        error: 'Internal server error'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
});