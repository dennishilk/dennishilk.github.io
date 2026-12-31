/* Original educational model, not an ARPANET or TCP stack. Costs are illustrative. */
export const NODES=Object.freeze([
 {id:"UCLA",x:20,y:72,network:"arpa"},{id:"UCSB",x:18,y:23,network:"arpa"},
 {id:"SRI",x:48,y:36,network:"arpa"},{id:"UTAH",x:78,y:17,network:"arpa"},
 {id:"PRNET",x:49,y:79,network:"radio"},{id:"SATNET",x:83,y:70,network:"satellite"}
].map(Object.freeze));
export const LINKS=Object.freeze([
 ["UCLA","UCSB",18],["UCLA","SRI",23],["UCSB","SRI",14],["SRI","UTAH",32],
 ["UCLA","PRNET",36],["SRI","PRNET",19],["SRI","SATNET",110],["UTAH","SATNET",126]
].map(([a,b,cost])=>Object.freeze({id:a+"-"+b,a,b,cost})));
export const STAGES=Object.freeze({
 ncp:Object.freeze({UCLA:"NCP",UCSB:"NCP",SRI:"NCP",UTAH:"NCP",PRNET:"off",SATNET:"off"}),
 transition:Object.freeze({UCLA:"DUAL",UCSB:"NCP",SRI:"DUAL",UTAH:"TCP/IP",PRNET:"TCP/IP",SATNET:"TCP/IP"}),
 tcp:Object.freeze(Object.fromEntries(NODES.map(n=>[n.id,"TCP/IP"])))
});
export const protocolsFor=stage=>stage==="ncp"?["NCP"]:stage==="transition"?["NCP","TCP","IP"]:stage==="tcp"?["TCP","IP"]:[];
export function supports(stage,id,protocol){
 const mode=STAGES[stage]?.[id];return protocol==="NCP"?["NCP","DUAL"].includes(mode):["TCP","IP"].includes(protocol)&&["TCP/IP","DUAL"].includes(mode);
}
export function linkAvailable(link,stage,protocol,disabled=[]){
 if(disabled.includes(link.id)||!STAGES[stage]||STAGES[stage][link.a]==="off"||STAGES[stage][link.b]==="off")return false;
 if(protocol==="NCP")return [link.a,link.b].every(id=>NODES.find(n=>n.id===id).network==="arpa");
 return protocol==="TCP"||protocol==="IP";
}
export function findRoute({stage="tcp",protocol="TCP",from="UCLA",to="SATNET",disabled=[]}={}){
 if(!protocolsFor(stage).includes(protocol))return {ok:false,reason:"protocol"};
 if(from===to||!NODES.some(n=>n.id===from)||!NODES.some(n=>n.id===to))return {ok:false,reason:"endpoints"};
 if(!supports(stage,from,protocol)||!supports(stage,to,protocol))return {ok:false,reason:"compatibility"};
 const costs=new Map(NODES.map(n=>[n.id,Infinity])),previous=new Map(),unvisited=new Set(costs.keys());
 costs.set(from,0);
 while(unvisited.size){
  const u=[...unvisited].sort((a,b)=>costs.get(a)-costs.get(b))[0];if(!Number.isFinite(costs.get(u)))break;
  unvisited.delete(u);if(u===to)break;
  for(const l of LINKS){if(!linkAvailable(l,stage,protocol,disabled))continue;
   const v=l.a===u?l.b:l.b===u?l.a:null;if(!v||!unvisited.has(v))continue;
   const d=costs.get(u)+l.cost;if(d<costs.get(v)){costs.set(v,d);previous.set(v,{node:u,link:l.id});}
  }
 }
 if(!Number.isFinite(costs.get(to)))return {ok:false,reason:"unreachable"};
 const nodes=[to],links=[];for(let u=to;u!==from;){const p=previous.get(u);links.unshift(p.link);nodes.unshift(p.node);u=p.node;}
 return {ok:true,nodes,links,cost:costs.get(to)};
}
export function simulate({protocol="TCP",...options}={}){
 options={...options,protocol};
 const route=findRoute(options);
 const message=Array.from(String(options.message??"")).slice(0,64);if(!route.ok)return {...route,events:[],segments:0,delivered:0,retries:0,lost:0,received:""};
 if(!message.length)return {ok:false,reason:"empty",events:[],segments:0,delivered:0,retries:0,lost:0,received:""};
 const chunks=[];for(let i=0;i<message.length;i+=8)chunks.push(message.slice(i,i+8).join(""));
 const events=[],received=[];let retries=0,lost=0,delivered=0;
 for(let i=0;i<chunks.length;i++){
  const attempt=(n)=>{events.push({type:"send",seq:i+1,attempt:n});for(let j=0;j<route.links.length;j++)events.push({type:"hop",seq:i+1,attempt:n,edge:route.links[j],from:route.nodes[j],to:route.nodes[j+1]});};
  attempt(1);
  if(options.drop&&i===0&&options.protocol!=="NCP"){
   lost++;events.push({type:"drop",seq:i+1});
   if(options.protocol==="TCP"){retries++;events.push({type:"retry",seq:i+1});attempt(2);}else continue;
  }
  received.push(chunks[i]);delivered++;events.push({type:"receive",seq:i+1});
  if(options.protocol==="TCP")events.push({type:"ack",seq:i+1});
 }
 return {...route,events,segments:chunks.length,delivered,retries,lost,received:received.join(""),complete:delivered===chunks.length};
}
