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

module.exports = router;