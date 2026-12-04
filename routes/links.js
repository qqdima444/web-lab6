const express = require('express');
const crypto = require('crypto');

const db = require('../database');
const { validateLink } = require('../validation');

const router = express.Router();

const BASE_URL = process.env.BASE_URL.replace(/\/+$/, '');

const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generateCode() {
    let code = '';

    for (let i = 0; i < 6; i++) {
        const index = crypto.randomInt(ALPHABET.length);
        code += ALPHABET[index];
    }

    return code;
}

function formatLink(row) {
    return {
        code: row.code,
        original_url: row.original_url,
        short_url: `${BASE_URL}/r/${row.code}`,
        created_at: row.created_at.toISOString(),
        clicks: row.clicks
    };
}

async function insertLink(code, originalUrl) {
    return db.oneOrNone(
        `INSERT INTO links (code, original_url)
         VALUES ($1, $2)
         ON CONFLICT (code) DO NOTHING
         RETURNING *`,
        [code, originalUrl]
    );
}

router.post('/', async (req, res) => {
    const data = validateLink(req.body, true);

    let link;

    if (data.alias !== undefined) {
        link = await insertLink(
            data.alias,
            data.original_url
        );

        if (!link) {
            return res.status(409).json({
                error: 'Alias already exists'
            });
        }
    } else {
        for (let attempt = 0; attempt < 10; attempt++) {
            const code = generateCode();

            link = await insertLink(
                code,
                data.original_url
            );

            if (link) {
                break;
            }
        }

        if (!link) {
            throw new Error('Failed to generate unique code');
        }
    }

    res.status(201)
        .location(`/api/links/${link.code}`)
        .json(formatLink(link));
});

router.get('/', async (req, res) => {
    const links = await db.any(
        `SELECT * FROM links
         ORDER BY created_at ASC, code ASC`
    );

    res.status(200).json(links.map(formatLink));
});

router.get('/:code', async (req, res) => {
    const link = await db.oneOrNone(
        'SELECT * FROM links WHERE code = $1',
        [req.params.code]
    );

    if (!link) {
        return res.status(404).json({
            error: 'Link not found'
        });
    }

    res.status(200).json(formatLink(link));
});

router.patch('/:code', async (req, res) => {
    const data = validateLink(req.body);

    const link = await db.oneOrNone(
        `UPDATE links
         SET original_url = $1
         WHERE code = $2
         RETURNING *`,
        [data.original_url, req.params.code]
    );

    if (!link) {
        return res.status(404).json({
            error: 'Link not found'
        });
    }

    res.status(200).json(formatLink(link));
});

router.delete('/:code', async (req, res) => {
    const result = await db.result(
        'DELETE FROM links WHERE code = $1',
        [req.params.code]
    );

    if (result.rowCount === 0) {
        return res.status(404).json({
            error: 'Link not found'
        });
    }

    res.status(204).end();
});

module.exports = router;