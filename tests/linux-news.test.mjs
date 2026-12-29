import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {recommend} from '../assets/blog/windows-10-esu-2027/decision-lab.js';

const root=new URL('../',import.meta.url),origin='https://www.dennishilk.com';
const read=p=>readFileSync(new URL(p,root),'utf8');
const specs=JSON.parse(read('content/linux-news/articles.json'));
const data=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]));

for(const a of specs){
  const prefix=a.lang==='de'?'de/':'',path=prefix+'blog/'+a.slug+'/index.html',url=origin+'/'+prefix+'blog/'+a.slug+'/';
  test(a.lang+' '+a.topic+': publication metadata, reciprocal routes and distribution agree',()=>{
    const html=read(path),article=data(html)['@graph'].find(n=>n['@type']==='BlogPosting');
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.equal(article.url,url);assert.equal(article.inLanguage,a.lang);
    assert.equal(article.datePublished,a.published);assert.equal(article.dateModified,a.modified);
    const minimumWords={'worldnode-nginx':1200,'epic-games-launcher-linux':900,'gog-galaxy-linux':1050};
    assert.ok(article.wordCount>=(minimumWords[a.topic]??1400));assert.equal(article.articleSection,a.category);
    for(const [key,value] of [['canonical',url],['description',a.description]]){
      const tags=[...html.matchAll(/<(?:link|meta)\b[^>]*>/g)].map(m=>attrs(m[0]));
      const found=tags.filter(t=>t.rel===key||t.name===key);assert.equal(found.length,1,key);assert.equal(found[0].href||found[0].content,value.replaceAll('&','&amp;'));
    }
    const pair=specs.find(b=>b.lang!==a.lang&&b.topic===a.topic),alternate=origin+'/'+(pair.lang==='de'?'de/':'')+'blog/'+pair.slug+'/';
    assert.ok(html.includes(`hreflang="${pair.lang}" href="${alternate}"`));
    assert.ok(html.includes('class="language-link" href="'+alternate.slice(origin.length)+'"'));
    assert.equal((html.match(/hreflang="x-default"/g)||[]).length,1);
    const feed=read(prefix+'blog/feed.xml');assert.equal(feed.split('<link>'+url+'</link>').length-1,1);
    const sitemapEntry=read('sitemap-blog.xml').match(/<url>[\s\S]*?<\/url>/g).find(s=>s.includes('<loc>'+url+'</loc>'));
    assert.ok(sitemapEntry);assert.ok(sitemapEntry.includes('<lastmod>'+a.modified+'</lastmod>'));
    for(const lang of ['en','de','x-default'])assert.ok(sitemapEntry.includes('hreflang="'+lang+'"'));
  });
  test(a.lang+' '+a.topic+': all local links, assets, fragments and accessible figures resolve',()=>{
    const html=read(path),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,'duplicate ID');
    for(const tag of [...html.matchAll(/<(?:a|img|source|link|script)\b[^>]*>/g)].map(m=>attrs(m[0]))){
      const href=tag.href||tag.src||tag.srcset;if(!href)continue;
      const link=new URL(href,url);if(link.origin!==origin)continue;
      const file=link.pathname.endsWith('/')?link.pathname+'index.html':link.pathname;
      assert.ok(existsSync(new URL(file.slice(1),root)),link.href);
      if(link.hash){const content=link.pathname===new URL(url).pathname?html:read(file.slice(1));assert.ok(content.includes('id="'+link.hash.slice(1)+'"'),link.href);}
    }
    const img=attrs(html.match(/<img\b[^>]*>/)[0]);assert.ok(img.alt.length>50);assert.ok(Number(img.width)>0&&Number(img.height)>0);
    if(a.heroMobileImage){
      const source=attrs(html.match(/<source media="\(max-width:650px\)"[^>]*>/)[0]);
      assert.equal(source.srcset,a.heroMobileImage);
    }else assert.match(html,/<source media="\(max-width:650px\)"[^>]*-mobile\.svg/);
    assert.ok(html.includes('<figcaption>'));
    const social=readFileSync(new URL(a.socialImage?.slice(1)||'assets/blog/linux-news/'+a.topic+'-social-'+a.lang+'.png',root));
    assert.equal(social.subarray(1,4).toString(),'PNG');assert.equal(social.readUInt32BE(16),1200);assert.equal(social.readUInt32BE(20),630);
  });
  test(a.lang+' '+a.topic+': copyable commands are diagnostic and repair prerequisites precede recovery',()=>{
    const body=read('content/linux-news/'+a.topic+'.'+a.lang+'.fragment');
    const commands=[...body.matchAll(/<pre\b[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/g)].map(m=>m[1].trim());
    // November features have operational checks in linux-deep-dives.test.mjs
    // and interactive checks in the shared browser suite.
    // Their copyable commands carry data-copy and keyboard-focus attributes.
    if(['apt-cve-2026-109518','ai-linux-kernel-948','plasma-68-wayland'].includes(a.topic))return;
    if(['ansible-galaxy-breach','anacron-backdoor'].includes(a.topic)){
      const html=read(path);
      assert.ok(html.includes('datetime="'+a.checked+'"'));
      assert.ok(html.indexOf('class="news-status"')<html.indexOf('class="news-hero"'));
      assert.ok(body.includes('data-incident-check'));
      assert.ok(body.includes('class="incident-timeline"'));
      assert.ok(body.includes('id="faq"'));
      const choices=[...body.matchAll(/data-choice="([^"]+)"/g)].map(m=>m[1]);
      const advice=[...body.matchAll(/data-advice="([^"]+)"/g)].map(m=>m[1]);
      assert.deepEqual(choices,advice);
      assert.ok(choices.length>=4);
      assert.ok(!/<div\b[^>]*data-advice="[^"]+"[^>]*\bhidden\b/.test(body),'all advice works without JS');
      for(const source of a.sourceUrls)assert.ok(html.includes('href="'+source+'"'),source);
      if(a.topic==='ansible-galaxy-breach'){
        for(const count of ['1.026','1,026'].filter(x=>a.lang==='de'?x.includes('.'):x.includes(',')))assert.ok(body.includes(count));
        assert.match(body,/374/);assert.match(body,/652/);
        assert.ok(body.includes('https://github.com/settings/applications'));
        assert.ok(body.includes('ansible-galaxy collection list'));
        assert.ok(body.includes('sha256sum -- ./collection-original.tar.gz'));
        assert.ok(body.includes('/blog/anacron-backdoor-cve-2026-159651/'));
        assert.ok(!commands.some(c=>/ansible-galaxy (?:collection|role) (?:install|download)|sudo|curl|wget/.test(c)));
      }else{
        for(const version of ['2.3-43','2.3-36','2.3-53.1','2.3-50ubuntu1.1','CVE-2026-159651','USN-9926-1'])assert.ok(body.includes(version),version);
        assert.ok(body.includes('apt-cache policy anacron'));
        assert.ok(body.includes('apt-get -s install --only-upgrade anacron'));
        assert.ok(body.includes('/blog/ansible-galaxy-breach-2026/'));
        assert.ok(!commands.some(c=>/sudo|curl|wget|apt-get (?!-s)/.test(c)));
      }
      return;
    }
    if(['mint-27','virtualbox-future','radeon-legacy-vulkan'].includes(a.topic)){
      const html=read(path);
      assert.ok(html.includes('datetime="'+a.checked+'"'));
      assert.ok(html.indexOf('class="news-status"')<html.indexOf('class="news-hero"'));
      assert.ok(body.includes('class="dec-lab"'));
      for(const source of a.sourceUrls)assert.ok(html.includes('href="'+source+'"'),source);
      if(a.topic==='mint-27'){
        assert.match(body,/2026\.12\.17\.1/);assert.match(body,/22\.3/);
        assert.ok(body.indexOf('cat /etc/os-release')<body.indexOf('sudo mintupgrade'));
        assert.ok(body.includes('data-checklist'));
      }else if(a.topic==='virtualbox-future'){
        assert.ok(body.includes('data-vm-choice'));
        assert.match(body,/qemu-img convert -p -f vdi -O qcow2/);
        assert.ok(body.includes('qemu-img check'));
        assert.ok(body.includes('id="migration"'));
      }else{
        assert.ok(body.includes('data-sparse'));
        assert.match(body,/Vulkan 1\.3/);assert.match(body,/Vulkan 1\.4/);
        assert.match(body,/GFX6/);assert.match(body,/vulkaninfo --summary/);
      }
      return;
    }

    if(a.topic==='windows-10-esu-2027'){
      assert.equal(commands.length,0);
      assert.match(body,/<code>winver<\/code>/);
      assert.match(body,/KB5126256/);
      assert.ok(body.includes('datetime="'+a.checked+'"'));
      assert.ok(body.includes('href="/linux-migration-companion/"'));
      assert.equal((body.match(/<select\b[^>]+ required>/g)||[]).length,11);
      for(const source of a.sourceUrls)assert.ok(body.includes('href="'+source+'"'),source);
      return;
    }
    if(a.topic==='linux-audio-rescue'){
      assert.ok(commands.length>=20);
      assert.ok(body.includes('session.suspend-timeout-seconds = 0'));
      assert.ok(body.includes('51-audio-rescue-spdif.conf.disabled'));
      return;
    }
    if(a.topic==='epic-games-launcher-linux'){
      assert.deepEqual(commands,[
        'yay -S epic-games-launcher-bin',
        'epic-games-launcher',
        String.raw`find "$HOME/.local/share/com.epicgames.eglv2/compat/runtime" -maxdepth 4 -type f -name version -print -exec head -n 2 {} \;`,
        '/home/nebu/.local/share/com.epicgames.eglv2/compat/runtime/GE-Proton10-34/version\n1774238111 GE-Proton10-34'
      ]);
      assert.equal((body.match(/<figure class="article-figure">/g)||[]).length,11);
      for(const source of a.sourceUrls)assert.ok(body.includes('href="'+source+'"'),source);
      return;
    }
    if(a.topic==='mt7612u'){
      for(const cmd of ['lsusb','lsusb -t','uname -r','modinfo mt76x2u','iw dev','modinfo -F firmware mt76x2u','rfkill list','iw reg get','nmcli device','sudo pacman -Syu linux-firmware-mediatek'])assert.ok(commands.includes(cmd),cmd);
      assert.ok(!commands.includes('lsusb -nn'));
      assert.ok(commands.indexOf('apt-cache policy firmware-mediatek')<commands.indexOf('sudo apt install firmware-mediatek'));
      assert.ok(commands.indexOf('pacman -Q linux-firmware-mediatek')<commands.indexOf('sudo pacman -Syu linux-firmware-mediatek'));
      assert.ok(!commands.some(c=>/curl|wget|modprobe -r|pacman -Sy /.test(c)));
      assert.equal((body.match(/class="mt-example"/g)||[]).length,6);
      assert.ok((body.match(/<h3>/g)||[]).length>=18);
      for(const source of a.sourceUrls)assert.ok(body.includes('href="'+source+'"'),source);
      const lead=read(a.leadFragment),html=read(path);
      assert.ok(lead.includes('quick-answer'));assert.ok(html.indexOf('id="quick-answer"')<html.indexOf('class="news-hero"'));
      assert.ok(html.includes('<a href="'+a.heroImage+'"'));
      const profile=read(prefix+'linux-hardware-explorer/wifi-mediatek-mt7612u/index.html');
      assert.ok(profile.includes('href="/'+prefix+'blog/'+a.slug+'/"'));
      assert.ok(html.includes('href="/'+prefix+'linux-hardware-explorer/wifi-mediatek-mt7612u/"'));
      return;
    }
    if(a.topic==='gog-galaxy-linux'){
      assert.deepEqual(commands,['WINEDLLOVERRIDES="ddraw.dll=n,b;dinput.dll=n,b" %command%']);
      assert.ok(body.includes('datetime="'+a.checked+'"'));
      for(const term of ['2027','Heroic','Master Source','Master Upscaled','Original','Enhanced'])assert.ok(body.includes(term),term);
      for(const source of a.sourceUrls)assert.ok(body.includes('href="'+source+'"'),source);
      return;
    }
    if(a.topic==='worldnode-nginx'){
      assert.equal(commands.length,6);
      for(const cmd of commands)assert.match(cmd,/^(?:apt-cache policy nginx|dpkg-query -W |systemctl status nginx |sudo zgrep )/);
      for(const cve of ['15176','93479','95101','97205','97629'])assert.ok(body.includes('CVE-2026-'+cve));
      assert.ok(body.includes('DSA-6575-1'));assert.ok(body.includes('1.26.3-3+deb13u10'));
      assert.ok(body.includes('/usr/bin/unattended-upgrade'));assert.ok(body.includes('2026-10-22T06:51:26+02:00'));
      assert.equal((body.match(/<figure class="wn-shot">/g)||[]).length,4);
      const html=read(path);
      assert.ok(html.includes('href="'+a.primarySourceUrl+'"'));
      assert.ok(html.includes('content="'+a.socialAlt+'"'));
      assert.ok(!html.includes('bugs.launchpad.net/bugs/2169738'));
      return;
    }
    assert.equal(commands.length,8);
    for(const cmd of commands)assert.match(cmd,/^(?:cat \/etc\/os-release|dpkg -l 'openssh-\*'|apt-cache policy openssh-server |dpkg-query --control-show openssh-server postrm|apt-get -s --reinstall install openssh-server-gssapi|sudo \/usr\/sbin\/sshd -t|systemctl status ssh\.service ssh\.socket |sudo journalctl -u ssh\.service -u ssh\.socket )/);
    const repair=body.indexOf('apt-get -s --reinstall');assert.ok(body.indexOf('class="news-callout"',body.indexOf('<h2 id="'+(a.lang==='de'?'wiederherstellen':'recovery')+'"'))<repair);
    assert.match(body,/USN-8928-1/);assert.match(body,/26\.04 LTS/);assert.match(body,/24\.04 LTS/);assert.match(body,/22\.04 LTS/);
    assert.ok(body.includes('datetime="'+a.checked+'"'));
  });
}

test('category navigation, visible totals, cards and RSS-source lists remain consistent',()=>{
  for(const prefix of ['','de/']){
    const html=read(prefix+'blog/index.html'),schema=data(html),list=schema['@graph'].find(n=>n['@type']==='ItemList');
    const cards=[...html.matchAll(/<a class="card-link" href="([^"]+)"/g)].map(m=>origin+m[1]);
    assert.equal(new Set(cards).size,cards.length);
    assert.equal(cards.length,list.numberOfItems);assert.equal(list.itemListElement.length,cards.length);
    assert.deepEqual(new Set(cards),new Set(list.itemListElement.map(n=>n.url)));
    assert.equal(Number(html.match(/<p class="blog-count">(\d+)/)[1]),cards.length);
    assert.equal((html.match(/<section id="linux-news"/g)||[]).length,1);
    assert.equal((html.match(/<section id="networks"/g)||[]).length,1);
    const section=html.match(/<section id="linux-news"[\s\S]*?<\/section>/)[0];
    const count=(section.match(/class="guide-card"/g)||[]).length;
    assert.equal(Number(section.match(/<span>(\d+)<\/span>/)[1]),count);
    assert.equal(Number(html.match(/href="#linux-news">[\s\S]*?<span>(\d+)<\/span>/)[1]),count);
    const entry=read('sitemap-blog.xml').match(/<url>[\s\S]*?<\/url>/g).find(s=>s.includes('<loc>'+origin+'/'+prefix+'blog/</loc>'));
    assert.ok(entry.includes('<lastmod>'+schema['@graph'].find(n=>n['@type']==='Blog').dateModified+'</lastmod>'));
  }
});

test('rebuild is deterministic and does not remove existing articles or change other sections',()=>{
  const paths=[...specs.map(a=>(a.lang==='de'?'de/':'')+'blog/'+a.slug+'/index.html'),'blog/index.html','de/blog/index.html','sitemap-blog.xml'];
  const before=paths.map(read);
  execFileSync(process.execPath,['scripts/build-linux-news.mjs'],{cwd:root});
  const hash=s=>createHash('sha256').update(s).digest('hex');
  paths.forEach((path,i)=>assert.equal(hash(read(path)),hash(before[i]),'rebuild changed '+path));
});


test('Decision Lab chooses routes and prerequisites from the actual answers',()=>{
  const defaults={edition:'home',managed:'no',win11:'unknown',account:'microsoft',region:'eea',workload:'office',apps:'no',anticheat:'no',spare:'no',priority:'balanced',live:'not-yet'};
  const cases=[
    [{},'live',['office','win11','noSpare']],
    [{workload:'dev',spare:'yes',live:'passed'},'migration',['dev','win11','spare']],
    [{live:'passed',apps:'unknown'},'live',['office','win11','unknownWorkload','noSpare']],
    [{win11:'yes',anticheat:'yes',workload:'gaming'},'windows',['gaming','windowsWorkload']],
    [{win11:'yes',priority:'low-change'},'windows',['office']],
    [{edition:'pro',win11:'no',apps:'yes',account:'local'},'esu',['office','windowsWorkload','requirements','eeaLocal']],
    [{edition:'proVariant',priority:'low-change'},'esu',['office','win11','requirements','eeaMicrosoft']],
    [{apps:'yes',account:'unknown'},'esu',['office','win11','windowsWorkload','requirements','eeaUnknown']],
    [{apps:'yes',region:'elsewhere'},'esu',['office','win11','windowsWorkload','requirements','region']],
    [{apps:'yes',region:'unknown'},'esu',['office','win11','windowsWorkload','requirements','region']],
    [{managed:'yes',win11:'yes',apps:'yes'},'verify',['office','windowsWorkload']],
    [{managed:'unknown'},'verify',['office','win11']],
    [{edition:'unknown',apps:'yes'},'verify',['office','win11','windowsWorkload']],
    [{edition:'other',apps:'yes'},'verify',['office','win11','windowsWorkload']],
  ];
  for(const [answers,route,notes] of cases)assert.deepEqual(recommend({...defaults,...answers}),{route,notes});
});

test('December incident guide filters combinations, resets and needs no external APIs', async()=>{
  const {runInNewContext}=await import('node:vm');
  const source=read('assets/blog/december-security-2026/incident.js');
  for(const lang of ['en','de']){
    for(const keys of [['oauth','publisher','downloads','unknown'],['stable','rolling','ubuntu','lts','other']]){
      const element=(extra={})=>({
        hidden:false,events:{},...extra,
        addEventListener(name,fn){this.events[name]=fn;},
        focus(){this.focused=true;}
      });
      const inputs=keys.map(choice=>element({dataset:{choice},checked:false}));
      const advice=keys.map(key=>element({dataset:{advice:key}}));
      const status=element({textContent:''}),reset=element({hidden:true});
      const check={
        querySelectorAll(s){return s==='input[data-choice]'?inputs:advice;},
        querySelector(s){return s==='[data-choice-status]'?status:reset;}
      };
      // The script receives only a document; no storage or networking APIs exist in the fixture.
      runInNewContext(source,{document:{documentElement:{lang},querySelectorAll:()=>[check]}});
      const visible=()=>advice.filter(p=>!p.hidden).map(p=>p.dataset.advice);
      assert.deepEqual(visible(),keys);assert.equal(reset.hidden,false);
      for(const input of inputs){
        input.checked=true;input.events.change();
        assert.deepEqual(visible(),[input.dataset.choice]);
        input.checked=false;input.events.change();
        assert.deepEqual(visible(),keys);
      }
      inputs[0].checked=true;inputs.at(-1).checked=true;inputs[0].events.change();
      assert.deepEqual(visible(),[keys[0],keys.at(-1)]);
      reset.events.click();assert.deepEqual(visible(),keys);assert.ok(inputs.every(i=>!i.checked));
      assert.ok(inputs[0].focused);
      assert.match(status.textContent,/keine Entwarnung|not an all-clear/);
    }
  }
});
