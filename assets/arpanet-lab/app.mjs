import {NODES,LINKS,STAGES,protocolsFor,linkAvailable,findRoute,simulate} from "./engine.mjs";
const de=document.documentElement.lang==="de",t=(a,b)=>de?b:a;
const root=document.getElementById("lab");if(!root)throw Error("Missing lab");
const $=id=>document.getElementById(id);
const stage=$("stage"),protocol=$("protocol"),from=$("from"),to=$("to"),message=$("message"),drop=$("drop"),send=$("send"),reset=$("reset"),controls=$("controls"),edges=$("edges"),svg=$("topology"),log=$("event-log"),routeText=$("route"),summary=$("result"),received=$("received");
const nodeNames={UCLA:"UCLA",UCSB:"UCSB",SRI:"SRI",UTAH:"UTAH",PRNET:"PRNET",SATNET:"SATNET"};
const nodeInfo={
 UCLA:t("University of California, Los Angeles: first ARPANET site; the first host-to-host contact originated here in October 1969.","University of California, Los Angeles: erster ARPANET-Standort; hier begann im Oktober 1969 die erste Host-zu-Host-Verbindung."),
 UCSB:t("University of California, Santa Barbara: one of the first four ARPANET sites, with research in interactive computing and graphics.","University of California, Santa Barbara: einer der ersten vier ARPANET-Standorte, unter anderem mit Forschung zur Computergrafik."),
 SRI:t("Stanford Research Institute (now SRI International): the second site and recipient of UCLA's first connection.","Stanford Research Institute (heute SRI International): zweiter Standort und Empfänger der ersten Verbindung von UCLA."),
 UTAH:t("University of Utah: fourth site of the early ARPANET, known for computer graphics research.","University of Utah: vierter Standort des frühen ARPANET, bekannt für Forschung zur Computergrafik."),
 PRNET:t("Packet radio network: a symbolic node representing wireless packet networks used in the internetworking experiments.","Paketfunknetz: ein symbolischer Knoten für drahtlose Paketnetze der Internetworking-Versuche."),
 SATNET:t("Satellite network: a symbolic node representing the experimental satellite network, not an exact geographic location.","Satellitennetz: ein symbolischer Knoten des experimentellen Satellitennetzwerks, kein exakter geografischer Standort.")
};
const reason={protocol:t("Protocol is not available in this phase.","Protokoll ist in dieser Phase nicht verfügbar."),endpoints:t("Choose two different endpoints.","Wähle zwei verschiedene Endpunkte."),compatibility:t("Both endpoints must support the selected protocol. Application relays from the historical migration are not simulated.","Beide Endpunkte müssen das gewählte Protokoll unterstützen. Historische Anwendungs-Relays werden nicht simuliert."),unreachable:t("No route remains between these endpoints.","Zwischen diesen Endpunkten ist kein Weg verfügbar."),empty:t("Enter a short message.","Gib eine kurze Nachricht ein.")};
const lines=new Map(),buttons=new Map(),checks=new Map();
const ns="http://www.w3.org/2000/svg";
for(const l of LINKS){
 const a=NODES.find(n=>n.id===l.a),b=NODES.find(n=>n.id===l.b),line=document.createElementNS(ns,"line");line.setAttribute("x1",a.x);line.setAttribute("y1",a.y);line.setAttribute("x2",b.x);line.setAttribute("y2",b.y);line.dataset.edge=l.id;svg.append(line);lines.set(l.id,line);
 const label=document.createElement("label"),c=document.createElement("input"),text=document.createElement("span");c.type="checkbox";c.checked=true;c.dataset.link=l.id;text.textContent=l.a+" ↔ "+l.b+" · "+l.cost+" ms";label.append(c,text);edges.append(label);checks.set(l.id,c);
}
for(const n of NODES){const b=document.createElement("button"),label=document.createElement("strong"),small=document.createElement("span");b.type="button";b.className="net-node";b.style.left=n.x+"%";b.style.top=n.y+"%";b.dataset.node=n.id;label.textContent=nodeNames[n.id];b.append(label,small);b.addEventListener("click",()=>{$("node-name").textContent=n.id;$("node-info").textContent=nodeInfo[n.id];for(const q of buttons.values())q.setAttribute("aria-pressed",String(q===b));});$("nodes").append(b);buttons.set(n.id,b);}
let generation=0,active=false;
function options(){return {stage:stage.value,protocol:protocol.value,from:from.value,to:to.value,disabled:[...checks].filter(([,c])=>!c.checked).map(([id])=>id),message:message.value,drop:drop.checked};}
function updateProtocol(){const old=protocol.value;protocol.replaceChildren();for(const p of protocolsFor(stage.value)){const o=document.createElement("option");o.value=p;o.textContent=p==="IP"?t("IP only (datagrams)","Nur IP (Datagramme)"):p;protocol.append(o);}if([...protocol.options].some(o=>o.value===old))protocol.value=old;else protocol.value=stage.value==="ncp"?"NCP":"TCP";if(stage.value==="ncp"){if(["PRNET","SATNET"].includes(from.value))from.value="UCLA";if(["PRNET","SATNET"].includes(to.value))to.value="UTAH";}update();}
function update(){
 const o=options(),r=findRoute(o);for(const n of NODES){const b=buttons.get(n.id),mode=STAGES[o.stage][n.id];b.querySelector("span").textContent=mode;b.classList.toggle("offline",mode==="off");b.classList.toggle("endpoint",n.id===o.from||n.id===o.to);b.setAttribute("aria-label",n.id+" — "+mode);}
 for(const l of LINKS){const line=lines.get(l.id),available=linkAvailable(l,o.stage,o.protocol,o.disabled);line.classList.toggle("down",!available);line.classList.toggle("route",r.ok&&r.links.includes(l.id));line.classList.remove("pulse");}
 for(const select of [from,to])for(const opt of select.options)opt.disabled=STAGES[o.stage][opt.value]==="off";
 drop.disabled=o.protocol==="NCP";if(drop.disabled)drop.checked=false;
 routeText.textContent=r.ok?r.nodes.join(" → ")+" · "+r.cost+" ms":reason[r.reason];routeText.dataset.ok=String(r.ok);send.disabled=active||!message.value.trim()||!r.ok;
 if(!active){summary.textContent=t("Ready for transmission.","Bereit zur Übertragung.");}
}
function append(s){const li=document.createElement("li");li.textContent=s;log.append(li);log.scrollTop=log.scrollHeight;}
const delay=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?0:105;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function stats(v){for(const k of ["segments","delivered","lost","retries"])$(k).textContent=String(v[k]??0);}
function idle(){active=false;controls.disabled=false;for(const b of buttons.values())b.disabled=false;update();}
async function transmit(){
 if(active)return;const o=options(),v=simulate(o);if(!v.ok){summary.textContent=reason[v.reason];return;}
 const token=++generation;active=true;controls.disabled=true;send.disabled=true;log.replaceChildren();stats({segments:v.segments});received.textContent="—";let delivered=0,lost=0,retries=0;
 for(const e of v.events){
  if(token!==generation)return;
  if(e.type==="send")append(t("SEND","SENDEN")+" #"+e.seq+" · "+t("attempt","Versuch")+" "+e.attempt);
  if(e.type==="hop"){const line=lines.get(e.edge);line.classList.add("pulse");append("  "+e.from+" → "+e.to);await pause(delay());if(token!==generation)return;line.classList.remove("pulse");}
  if(e.type==="drop"){lost++;append(t("DROP: first unit lost","VERLUST: erste Einheit verworfen"));}
  if(e.type==="retry"){retries++;append(t("TCP: simulated timeout; retransmit","TCP: simulierter Timeout; erneut senden"));}
  if(e.type==="receive"){delivered++;append(t("RECEIVED","EMPFANGEN")+" #"+e.seq);}
  if(e.type==="ack")append("ACK #"+e.seq);
  stats({segments:v.segments,delivered,lost,retries});
 }
 if(token!==generation)return;received.textContent=v.received||"—";idle();summary.textContent=v.complete?t("Complete message received.","Vollständige Nachricht empfangen."):t("Partial result: IP alone does not repair loss.","Teilergebnis: IP allein repariert keinen Paketverlust.");
}
stage.addEventListener("change",updateProtocol);for(const el of [protocol,from,to,drop,message,edges])el.addEventListener(el===message?"input":"change",update);send.addEventListener("click",transmit);reset.addEventListener("click",()=>{generation++;active=false;controls.disabled=false;stage.value="tcp";protocol.value="TCP";from.value="UCLA";to.value="SATNET";message.value=t("HELLO INTERNET","HALLO INTERNET");drop.checked=false;for(const c of checks.values())c.checked=true;log.replaceChildren();stats({});received.textContent="—";updateProtocol();buttons.get("UCLA").click();});controls.disabled=false;updateProtocol();buttons.get("UCLA").click();
