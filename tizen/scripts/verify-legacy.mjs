import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { parse } from 'acorn';
import postcss from 'postcss';

const html = readFileSync('www/index.html', 'utf8');
const entry = html.match(/<script id="pelagica-bundle" src="(\.\/assets\/[^"]+\.js)"><\/script>/);
if (!entry || !existsSync('www/' + entry[1])) throw new Error('Missing classic application bundle');
if (/\btype=["']module["']|\brel=["']modulepreload["']|\bcrossorigin\b/i.test(html)) {
    throw new Error('Module/MIME-dependent loading in legacy HTML');
}
if (!html.includes('legacy-startup.js') || !html.includes('id="legacy-boot"')) {
    throw new Error('Missing independent startup diagnostics');
}
const entryPath = 'www/' + entry[1].slice(2);
const js = readdirSync('www/assets').filter(f => f.endsWith('.js')).map(f => 'www/assets/' + f)
    .concat('www/legacy-layout.js', 'www/legacy-startup.js');
function check(node, file, classic) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'ChainExpression' || node.operator === '??') {
        throw new Error('Unsupported Chrome 69 syntax in ' + file + ': ' + node.type);
    }
    if (classic && (['ImportExpression', 'ImportDeclaration', 'ExportNamedDeclaration', 'ExportDefaultDeclaration', 'ExportAllDeclaration'].includes(node.type) || (node.type === 'MetaProperty' && node.meta.name === 'import'))) {
        throw new Error('Unexpected module syntax in classic startup: ' + node.type);
    }
    for (const v of Object.values(node)) {
        if (Array.isArray(v)) v.forEach(x => check(x, file, classic));
        else if (v && typeof v === 'object') check(v, file, classic);
    }
}
for (const f of js) {
    const classic = f === entryPath || f.endsWith('legacy-startup.js') || f.endsWith('legacy-layout.js');
    try {
        check(parse(readFileSync(f, 'utf8'), { ecmaVersion: 2020, sourceType: classic ? 'script' : 'module' }), f, classic);
    } catch (err) { throw new Error(f + ': ' + err.message); }
}
for (const f of readdirSync('www/assets').filter(f => f.endsWith('.css'))) {
    const root = postcss.parse(readFileSync('www/assets/' + f, 'utf8'));
    root.walkAtRules(r => { if (r.name === 'layer' || r.name === 'property') throw new Error('Unsupported CSS ' + r.name + ' in ' + f); });
    root.walkDecls(d => {
        if (d.prop === 'aspect-ratio' || /\d(?:sv|lv|dv)[hw]\b/.test(d.value)) {
            throw new Error('Unsupported viewport/aspect property in ' + f + ': ' + d.toString());
        }
    });
}
if (!readFileSync('www/config.xml','utf8').includes('required_version="5.5"')) throw new Error('Manifest not Tizen 5.5');
console.log('Verified classic local startup bundle, diagnostics, manifest, CSS lowering and ' + js.length + ' JS files. No module imports in startup; hardware verification still required.');
