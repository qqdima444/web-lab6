function badRequest(message) {
    const error = new Error(message);
    error.status = 400;
    throw error;
}

function validateUrl(value) {
    if (
        typeof value !== 'string' ||
        value.length > 2048 ||
        !/^https?:\/\//.test(value) ||
        /\s/.test(value) ||
        value.includes('\\')
    ) {
        badRequest('Invalid URL');
    }

    let url;

    try {
        url = new URL(value);
    } catch {
        badRequest('Invalid URL');
    }

    if (!url.hostname || url.username || url.password) {
        badRequest('Invalid URL');
    }

    return url.href;
}

function validateAlias(alias) {
    if (
        typeof alias !== 'string' ||
        alias.length < 3 ||
        alias.length > 20 ||
        /[^a-zA-Z0-9]/.test(alias)
    ) {
        badRequest('Invalid alias');
    }

    return alias;
}

function validateLink(body, allowAlias = false) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        badRequest('Invalid request body');
    }

    const allowedFields = allowAlias
        ? ['original_url', 'alias']
        : ['original_url'];

    for (const field of Object.keys(body)) {
        if (!allowedFields.includes(field)) {
            badRequest('Unexpected field: ' + field);
        }
    }

    const data = {
        original_url: validateUrl(body.original_url)
    };

    if (allowAlias && Object.hasOwn(body, 'alias')) {
        data.alias = validateAlias(body.alias);
    }

    return data;
}

module.exports = { validateLink };