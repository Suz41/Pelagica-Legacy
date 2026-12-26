import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';
import { transform } from 'lightningcss';
import selectorParser from 'postcss-selector-parser';

// Tailwind v4 remains the utility generator, then lower its emitted CSS only
// for the legacy widget. Other platforms retain their original styling.
function unwrap(rule) { rule.replaceWith(...(rule.nodes || [])); }
// Split CSS shorthand values without splitting spaces inside calc()/var().
function splitValues(value) {
    const parts=[]; let depth=0, start=0;
    for(let i=0;i<value.length;i++) {
        if(value[i]==='(') depth++;
        if(value[i]===')') depth--;
        if(depth===0 && /\s/.test(value[i])) {
            if(i>start) parts.push(value.slice(start,i));
            start=i+1;
        }
    }
    if(start<value.length) parts.push(value.slice(start));
    return parts;
}
function physicalFallback(d) {
    const logical=/^(margin|padding|inset|border)-(inline|block)(?:-(start|end))?$/.exec(d.prop);
    let props, vals=splitValues(d.value);
    if(d.prop==='inset') {
        props=['top','right','bottom','left'];
        vals=[vals[0],vals[1]||vals[0],vals[2]||vals[0],vals[3]||vals[1]||vals[0]];
    } else if(logical) {
        const [,base,axis,edge]=logical;
        const sides=axis==='inline'?['left','right']:['top','bottom'];
        if(edge) sides.splice(0,2,sides[edge==='start'?0:1]);
        props=sides.map(side=>base==='inset'?side:base+'-'+side);
        vals=props.map((_,i)=>vals[i]||vals[0]);
    }
    // Direction-independent block and LTR inline fallbacks. Keep the logical
    // declarations for newer engines and their correct writing-mode behavior.
    if(props) props.forEach((prop,i)=>d.cloneBefore({prop,value:vals[i]}));
}
function rgbChannels(hex) {
    let h = hex.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map(x => x+x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return [0,2,4].map(i => parseInt(h.slice(i,i+2),16)).join(',');
}
function lowerSelector(input) {
    const root = selectorParser().astSync(input);
    // :has() is not representable in CSS69. Mirror it with a data attribute
    // maintained by the legacy runtime on elements using these selectors.
    root.walkPseudos(p => {
        if (p.value === ':has') {
            const argument = p.nodes.map(n=>n.toString()).join(',');
            const key = Buffer.from(argument).toString('hex');
            hasSelectors.set(key, argument);
            p.replaceWith(selectorParser.attribute({attribute:'data-legacy-has-'+key}));
        }
        if (p.value === ':focus-visible') p.value = ':focus';
    });
    let output = [];
    // Expand :is/:where and their -webkit-any variants, including Tailwind's
    // ancestor forms (.utility:is(.group *)) and direct-child forms.
    function expand(nodes, depth = 0) {
        if (depth > 30) return [];
        const i = nodes.findIndex(n => n.type === 'pseudo' && [':is',':where',':-webkit-any'].includes(n.value));
        if (i < 0) {
            const notIndex = nodes.findIndex(n=>n.type==='pseudo' && n.value===':not' && n.nodes?.length && (n.nodes.length!==1 || n.nodes[0].nodes.some(x=>x.type==='pseudo' && [':is',':where',':-webkit-any'].includes(x.value))));
            if(notIndex>=0) {
                const n=nodes[notIndex]; const parts=n.nodes.flatMap(s=>expand(s.nodes,depth+1));
                return expand([...nodes.slice(0,notIndex),...parts.map(s=>selectorParser.pseudo({value:':not',nodes:[selectorParser.selector({nodes:s.map(x=>x.clone())})]})),...nodes.slice(notIndex+1)],depth+1);
            }
            return [nodes];
        }
        const pseudo=nodes[i];
        return pseudo.nodes.flatMap(s=>expand(s.nodes,depth+1)).flatMap(arg=>{
            const last = arg.length-1;
            if(arg[last]?.type==='universal' && arg[last-1]?.type==='combinator') {
                return expand([...arg.slice(0,last),...nodes.slice(0,i),...nodes.slice(i+1)],depth+1);
            }
            return expand([...nodes.slice(0,i),...arg,...nodes.slice(i+1)],depth+1);
        });
    }
    for(const s of root.nodes) for (const nodes of expand(s.nodes)) {
        const str=nodes.map(n=>n.toString()).join('').trim();
        if(str && !/:(?:is|where|has|host|focus-visible)\(/.test(str) && !str.includes('::backdrop') && !str.includes(':host') && !str.includes(':-moz-')) output.push(str);
    }
    return [...new Set(output)].join(', ');
}
const hasSelectors=new Map();
for (const file of readdirSync('www/assets').filter(f=>f.endsWith('.css'))) {
    const filename='www/assets/'+file;
    const root=postcss.parse(transform({filename:file,code:readFileSync(filename),targets:{chrome:69<<16},minify:false}).code.toString());
    // Move Tailwind's typed custom-property initial values into ordinary rules.
    root.walkAtRules('property',a=>a.remove());
    root.walkAtRules('layer',a=>{if(a.nodes?.length) unwrap(a);else a.remove();});
    root.walkAtRules('supports',a=>{
        if(a.params.includes('-webkit-hyphens') || /color:\s*color-mix/.test(a.params)) unwrap(a);
        else if(/color:\s*lab\(|linear-gradient\(in lab/.test(a.params)) a.remove();
    });
    root.walkDecls(d=>{
        physicalFallback(d);
        if(d.prop.startsWith('--') && /^#[\da-f]{3,8}$/i.test(d.value)) {
            const rgb=rgbChannels(d.value);if(rgb) d.cloneAfter({prop:d.prop+'-legacy-rgb',value:rgb});
        }
        // Use legacy rgba syntax for variable alpha blends, keep existing
        // fallback for more complex mixtures (e.g. shadow and hover tint).
        if(d.value.includes('color-mix(')) {
            const value=d.value.replace(/color-mix\(in \w+,\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)/g,(_,v,a)=>`rgba(var(${v}-legacy-rgb), ${Number(a)/100})`);
            if(value.includes('color-mix(')) {d.remove();return;}
            d.value=value;
        }
        if(d.prop==='scale') {d.prop='transform';d.value='scale(var(--tw-scale-x, 1), var(--tw-scale-y, 1))';}
        if(d.prop==='translate') {d.prop='transform';d.value='translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0))';}
        if(d.prop==='transition-property')d.value=d.value.replace(/\b(?:scale|translate|rotate)\b/g,'transform');
        if(d.prop==='--tw-scale-x'||d.prop==='--tw-scale-y')d.value=d.value.replace(/^([\d.]+)%$/,(_,x)=>String(Number(x)/100));
    });
    root.walkRules(rule=>{if(rule.parent.type==='atrule' && /keyframes$/.test(rule.parent.name))return; const lowered=lowerSelector(rule.selector);if(lowered)rule.selector=lowered;else rule.remove();});
    // Unlike grid, flex gap is unavailable. Keep grid gap unchanged, use
    // adjacent-sibling margins on flex containers, including column layouts.
    if(file.startsWith('app-') || file.startsWith('index-') || file.startsWith('style-')) {
        let fallback='\n/* Tizen 5.5 flex gap fallbacks (only on engines without flex gap) */\n';
        const gaps={'0':'0px','0.5':'calc(var(--spacing) * .5)','1':'var(--spacing)','1.5':'calc(var(--spacing) * 1.5)','2':'calc(var(--spacing) * 2)','2.5':'calc(var(--spacing) * 2.5)','3':'calc(var(--spacing) * 3)','4':'calc(var(--spacing) * 4)','6':'calc(var(--spacing) * 6)','8':'calc(var(--spacing) * 8)','(--card-spacing)':'var(--card-spacing)'};
        for(const [n,v] of Object.entries(gaps)) {
            const cls='.gap-'+n.replace(/[^a-z0-9-]/gi,c=>'\\'+c);
            const prefix='.legacy-no-flex-gap ';
            fallback+=['.flex','.inline-flex'].map(f=>prefix+f+cls+':not(.flex-col):not(.flex-col-reverse):not(.flex-row-reverse)>*+*').join(',')+'{margin-left:'+v+'}\n';
            fallback+=['.flex','.inline-flex'].map(f=>prefix+f+'.flex-col'+cls+'>*+*').join(',')+'{margin-top:'+v+'}\n';
        }
        root.append(postcss.parse(fallback));
    }
    writeFileSync(filename,root.toString());
}
writeFileSync('www/legacy-has.json',JSON.stringify([...hasSelectors]));
console.log('Legacy CSS: flattened layers, expanded selectors, normalized colors and transforms; '+hasSelectors.size+' :has() conditions.');
const runtime = `(function(){
'use strict';
var conditions=${JSON.stringify([...hasSelectors])};
var pending=false;
var flex=document.createElement('div');
flex.style.cssText='position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px;';
flex.appendChild(document.createElement('div'));
flex.appendChild(document.createElement('div'));
document.body.appendChild(flex);
if(flex.scrollHeight!==1)document.documentElement.classList.add('legacy-no-flex-gap');
document.body.removeChild(flex);
var nativeAspect=window.CSS&&CSS.supports&&CSS.supports('aspect-ratio','1 / 1');
var resizeObserver=!nativeAspect&&typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
var observed=new WeakSet();
function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
function update(){
 pending=false;
 var cards=nativeAspect?[]:document.querySelectorAll('.aspect-video,.aspect-square,[class~="aspect-2/3"]');
 for(var i=0;i<cards.length;i++){
  var el=cards[i];if(el.tagName==='IMG')continue;
  var ratio=el.classList.contains('aspect-video')?9/16:el.classList.contains('aspect-2/3')?3/2:1;
  var width=el.getBoundingClientRect().width;
  if(width>0){var height=Math.round(el.offsetWidth*ratio)+'px';if(el.style.height!==height)el.style.height=height;}
  if(resizeObserver&&!observed.has(el)){resizeObserver.observe(el);observed.add(el);}
 }
 var candidates=document.querySelectorAll('[class*="has-"],[class*="group/avatar-group"]');
 for(var k=0;k<candidates.length;k++)for(var j=0;j<conditions.length;j++){
  var node=candidates[k], entry=conditions[j], query=entry[1].trim(), matched=false;
  try{if(query.charAt(0)==='>'){for(var c=0;c<node.children.length;c++)if(node.children[c].matches(query.slice(1).trim()))matched=true;}else matched=!!node.querySelector(query);}catch(e){}
  var attr='data-legacy-has-'+entry[0];if(matched&&!node.hasAttribute(attr))node.setAttribute(attr,'');else if(!matched&&node.hasAttribute(attr))node.removeAttribute(attr);
 }
}
new MutationObserver(schedule).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-size','data-slot','data-icon']});
window.addEventListener('resize',schedule);schedule();
})();`;
writeFileSync('www/legacy-layout.js',runtime);
const html=readFileSync('www/index.html','utf8');
const moduleTags=[...html.matchAll(/<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']([^"']+)["'][^>]*><\/script>/g)];
if(moduleTags.length !== 1) throw new Error('Expected exactly one Vite module entry to convert to classic script');
const [entryTag,entrySrc]=moduleTags[0];
if(!entrySrc.startsWith('./assets/')) throw new Error('Legacy widget must use a relative local bundle');
const classicHtml=html.replace(entryTag,'')
    .replace(/<link\b[^>]*\brel=["']modulepreload["'][^>]*>/g,'')
    .replace(/\s+crossorigin(?:=["'][^"']*["'])?/g,'')
    .replace('</body>','<script src="./legacy-layout.js"></script>\n<script id="pelagica-bundle" src="'+entrySrc+'"></script>\n</body>');
writeFileSync('www/index.html',classicHtml);
