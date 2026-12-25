export function parseFrontmatter(raw) {
    const normalized = raw.replace(/\r\n/g, '\n');
    const match = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
    if (!match) return { data: {}, content: normalized };

    const fm = match[1];
    const content = normalized.slice(match[0].length);
    const data = {};

    fm.split('\n').forEach(line => {
        const idx = line.indexOf(':');
        if (idx === -1) return;
        const key = line.slice(0, idx).trim();
        if (!key) return;
        let val = line.slice(idx + 1).trim();
        if (
            (val.startsWith('"') && val.endsWith('"')) ||
            (val.startsWith("'") && val.endsWith("'"))
        ) {
            val = val.slice(1, -1);
        } else if (val === 'true') {
            val = true;
        } else if (val === 'false') {
            val = false;
        }
        data[key] = val;
    });

    return { data, content };
}
