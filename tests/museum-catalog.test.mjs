import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../museum/index.html',import.meta.url),'utf8');const cards=[...html.matchAll(/<a class="catalog-card ([^"]+)"([\s\S]*?)<\/a>/g)];
const sandbox={};runInNewContext(readFileSync(new URL('../assets/museum-catalog/catalog.js',import.meta.url),'utf8'),sandbox);const {normalize,matches}=sandbox.MuseumCatalog;
test('all 28 exhibits have unique crawlable existing destinations and complete bilingual copy',()=>{
 assert.equal(cards.length,28);const destinations=new Set(),counts={};
 for(const [raw,,rest] of cards){const url=rest.match(/href="([^"]+)"/)[1];assert.ok(!destinations.has(url));destinations.add(url);assert.ok(existsSync(new URL('../'+url.slice(1)+'index.html',import.meta.url)),url);
 const category=rest.match(/data-category="([^"]+)"/)[1];counts[category]=(counts[category]||0)+1;assert.match(raw,/data-status="available"/);assert.match(raw,/<h3 [^>]*data-en="[^"\n]+" data-de="[^"\n]+"/);assert.match(raw,/<p [^>]*data-en="[^"\n]+" data-de="[^"\n]+"/);
 const native=rest.match(/data-native-de="([^"]+)"/);if(native)assert.ok(existsSync(new URL('../'+native[1].slice(1)+'index.html',import.meta.url)));
 }
 assert.deepEqual(counts,{retro:10,hardware:5,linux:4,network:5,security:4});
 for(const url of ['/museum/jurassic-park-sgi/','/museum/apollo-11/','/museum/imsai-8080/','/wopr/','/museum/c64/','/museum/ibm-pc-xt/','/museum/apollo-dsky/','/museum/bios-setup/','/museum/dos-setup/','/museum/crt-remote-terminal/','/museum/debian-server-experiment/','/museum/linux-terminal-academy/','/museum/failure-lab/','/museum/linux-game-install/','/museum/bbs-system/','/museum/unix-time-sharing-center/','/museum/telephone-exchange/','/museum/modem-lab/','/museum/arpanet/','/museum/malware-history/','/museum/password-cracking-lab/','/museum/cryptography-lab/','/museum/archive-recovery-lab/','/lab/raymosaic/','/museum/graphics-pipeline-lab/'])assert.ok(destinations.has(url),url);
});
test('search combines all query terms with topic selection and handles accents, case and punctuation',()=>{
 const entry={category:'security',search:normalize('Kryptografie-Labor cryptography Rätsel SHA-256 Straße')};
 assert.ok(matches(entry,'KRYPTografie sha-256','security'));assert.ok(matches(entry,'rätsel'));assert.ok(matches(entry,'strasse'));assert.ok(matches(entry,''));assert.ok(!matches(entry,'sha no-such-word'));assert.ok(!matches(entry,'sha','linux'));assert.ok(matches(entry,'  --  '));
});
test('directory is progressive and scoped: static links, hidden JS controls, accessible feedback, no exhibit runtimes',()=>{
 assert.match(html,/class="catalog-controls" hidden/);assert.match(html,/id="catalog-count" role="status" aria-live="polite"/);assert.match(html,/id="catalog-search" type="search"/);assert.match(html,/class="catalog-context"/);assert.match(html,/assets\/museum-catalog\/catalog\.css/);assert.doesNotMatch(html,/c64-(?:machine|worker|lab)\.js|password-cracking-lab\/ui\.js/);
 assert.ok(html.indexOf('museum-card-lost-administrator')<html.indexOf('catalog-grid'));assert.ok(html.indexOf('museum-card-author-lab')<html.indexOf('catalog-grid'));
 const css=readFileSync(new URL('../assets/museum-catalog/catalog.css',import.meta.url),'utf8');assert.match(css,/prefers-reduced-motion/);assert.match(css,/\.museum-catalog-page \[hidden\]/);assert.doesNotMatch(css,/@import|https?:/);
});

test('Apollo 11 follows Apollo DSKY at 07, retaining all other exhibit order and bilingual destinations',()=>{
 const names=cards.map(([,name])=>name);
 assert.deepEqual(names,['museum-card-imsai','museum-card-wopr','museum-card-sgi','museum-card-c64','museum-card-ibm','museum-card-dsky','museum-card-apollo11','museum-card-bios','museum-card-dos','museum-card-crt-terminal','museum-card-chernobyl','museum-card-storage','museum-card-dual-isa','museum-card-raymosaic','museum-card-graphics-pipeline','museum-card-debian','museum-card-linux-academy','museum-card-failure-lab','museum-card-linux-game','museum-card-bbs','museum-card-unix-center','museum-card-telephone','museum-card-modem','museum-card-arpanet','museum-card-malware','museum-card-cryptography','museum-card-crypto-history','museum-card-archive']);
 assert.deepEqual(cards.map(([raw])=>raw.match(/class="catalog-number" aria-hidden="true">(\d+)/)[1]),Array.from({length:28},(_,i)=>String(i+1).padStart(2,'0')));
 assert.equal(names.indexOf('museum-card-apollo11'),names.indexOf('museum-card-dsky')+1);
 const apolloPair=cards.filter(([raw])=>matches({category:'retro',search:normalize(raw)},'apollo','retro'));
 assert.deepEqual(apolloPair.map(([,name])=>name),['museum-card-dsky','museum-card-apollo11']);
 for(const [raw,name] of apolloPair){const route=name==='museum-card-dsky'?'apollo-dsky':'apollo-11';assert.ok(raw.includes('href="/museum/'+route+'/"'));assert.ok(raw.includes('data-native-de="/de/museum/'+route+'/"'));}
});


test('RAYMOSAIC is a normal bilingual museum exhibit with working canonical lab destinations',()=>{
 const ray=cards.find(([raw,name])=>name==='museum-card-raymosaic');assert.ok(ray);
 const [html]=ray;
 assert.match(html,/href="\/lab\/raymosaic\/"/);
 assert.match(html,/data-native-de="\/de\/lab\/raymosaic\/"/);
 assert.match(html,/data-category="hardware"/);
 assert.match(html,/data-en="RAYMOSAIC · Draw with Light"/);
 assert.match(html,/data-de="RAYMOSAIC · Zeichne mit Licht"/);
 assert.match(html,/class="catalog-number" aria-hidden="true">14<\/span>/);
 assert.match(html,/448 simulated mirrors/);
 assert.match(html,/GIF/);
 assert.match(html,/class="catalog-card-foot"/);
 assert.match(html,/class="catalog-enter"/);
 assert.ok(existsSync(new URL('../lab/raymosaic/index.html',import.meta.url)));
 assert.ok(existsSync(new URL('../de/lab/raymosaic/index.html',import.meta.url)));
 assert.match(html,/data-keywords="[^"]*lichtkunst/);
});

test('ARPANET is a normal network exhibit with bilingual link and number 24',()=>{const [raw]=cards.find(([,name])=>name==='museum-card-arpanet');assert.match(raw,/data-category="network"/);assert.match(raw,/data-native-de="\/de\/museum\/arpanet\//);assert.match(raw,/class="catalog-number" aria-hidden="true">24</);assert.ok(matches({category:'network',search:normalize(raw)},'tcp ip','network'));});
