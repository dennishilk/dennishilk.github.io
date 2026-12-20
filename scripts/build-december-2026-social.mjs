import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'assets/blog/december-2026');
const cards=[
 ['mint-27','de','#8dd3ad','Linux Mint 27','Adrien','Neuerungen · Upgrade','Cinnamon 6.8 / Wayland'],
 ['mint-27','en','#8dd3ad','Linux Mint 27','Adrien','What’s new · Upgrade','Cinnamon 6.8 / Wayland'],
 ['virtualbox-future','de','#80cadc','VirtualBox','Wie geht es weiter?','KVM · QEMU · Alternativen','Migration ohne Datenverlust?'],
 ['virtualbox-future','en','#80cadc','VirtualBox','What comes next?','KVM · QEMU · Alternatives','A careful migration guide'],
 ['radeon-legacy-vulkan','de','#f29d79','Radeon HD 7970','15 Jahre später','RADV · Vulkan · Mesa 27.0','Was die neuen Patches ändern'],
 ['radeon-legacy-vulkan','en','#f29d79','Radeon HD 7970','15 years later','RADV · Vulkan · Mesa 27.0','What the new patches change']
];
for(const [id,lang,accent,heading,sub,topic,detail] of cards){
 const draw = id==='mint-27'
  ? "roundrectangle 855,190 1100,418 18,18 rectangle 876,211 1079,382 line 918,399 1037,399"
  : id==='virtualbox-future'
  ? "roundrectangle 845,162 1048,340 10,10 roundrectangle 887,217 1100,412 10,10 line 906,250 1080,250 line 906,280 1030,280"
  : "roundrectangle 865,206 1080,421 14,14 rectangle 906,247 1039,380 line 835,253 865,253 line 835,299 865,299 line 835,345 865,345 line 1080,253 1110,253 line 1080,299 1110,299 line 1080,345 1110,345 line 912,176 912,206 line 958,176 958,206 line 1004,176 1004,206 line 912,421 912,451 line 958,421 958,451 line 1004,421 1004,451";
 execFileSync('magick',['-size','1200x630','gradient:#0b151e-#22323c','-stroke','#40515c','-strokewidth','2','-fill','none','-draw','roundrectangle 32,30 1168,600 18,18',
 '-stroke',accent,'-strokewidth','6','-draw','line 60,75 1140,75','-strokewidth','3','-draw',draw,
 '-stroke','none','-font','DejaVu-Sans','-fill',accent,'-pointsize','22','-annotate','+65+135','DENNIS HILK  /  LINUX  /  20 DEC 2026',
 '-font','DejaVu-Sans-Bold','-fill','#f0f7f8','-pointsize','66','-annotate','+65+243',heading,
 '-pointsize','48','-annotate','+65+314',sub,
 '-font','DejaVu-Sans','-fill',accent,'-pointsize','29','-annotate','+65+397',topic,
 '-fill','#c8d8dd','-pointsize','23','-annotate','+65+446',detail,
 '-fill','#a4b8c2','-pointsize','20','-annotate','+65+552','dennishilk.com','-strip','PNG24:'+resolve(output,id+'-social-'+lang+'.png')]);
}
