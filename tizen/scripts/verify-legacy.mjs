import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'acorn';
import postcss from 'postcss';
const js = readdirSync('www/assets').filter(f=>f.endsWith('.js')).map(f=>'www/assets/'+f).concat('www/legacy-layout.js');
function check(node, file) {
 if(!node || typeof node !== 'object') return;
 if(node.type==='ChainExpression'||node.operator==='??')throw new Error('Unsupported Chrome 69 syntax in '+file+': '+node.type);
 for(const v of Object.values(node)) if(Array.isArray(v))v.forEach(x=>check(x,file));else if(v&&typeof v==='object')check(v,file);
}
for(const f of js) {try{check(parse(readFileSync(f,'utf8'),{ecmaVersion:2020,sourceType:'module',allowHashBang:true}),f);}catch(err){throw new Error(f+': '+err.message)}}
for(const f of readdirSync('www/assets').filter(f=>f.endsWith('.css'))) {
 const root=postcss.parse(readFileSync('www/assets/'+f,'utf8'));
 root.walkAtRules(r=>{if(r.name==='layer'||r.name==='property')throw new Error('Unsupported CSS '+r.name+' in '+f)});
}
if(!readFileSync('www/config.xml','utf8').includes('required_version="5.5"'))throw new Error('Manifest not Tizen 5.5');
console.log('Verified manifest, CSS layer/property lowering, and '+js.length+' JavaScript files parse with ES2020 grammar (including import()) and no optional chaining, nullish coalescing. This is not hardware verification.');
