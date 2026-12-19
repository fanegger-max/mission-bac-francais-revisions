// Classification only: embedding permission must be verified separately.
export function resolveResource(raw,kind="other"){
 const fallback={kind:"unsupported",strategy:"unavailable",source:null,embed:null};
 if(typeof raw!=="string"||!raw.trim())return fallback;
 const match=/^https:\/\/([a-z0-9.-]+)(\/[^\s]*)?$/i.exec(raw.trim());
 if(!match)return fallback;
 const host=match[1].toLowerCase(),path=match[2]||"/",source=raw.trim();
 const external={kind:"external",strategy:"external",source,embed:null};
 if(host==="missionbacfrancais.fr"||host==="www.missionbacfrancais.fr"){
 return {kind:kind==="video"?"wordpress-video":"wordpress",strategy:"integration-candidate",source,embed:null};
 }
 if(host==="youtu.be"||host==="www.youtube.com"||host==="youtube.com"){
 const id=host==="youtu.be"?/^\/([\w-]{11})(?:[?#]|$)/.exec(path)?.[1]:/^\/watch\?[^#]*?\bv=([\w-]{11})(?:[&#]|$)/.exec(path)?.[1]||/^\/embed\/([\w-]{11})(?:[?#]|$)/.exec(path)?.[1];
 if(id)return {kind:"youtube",strategy:"integration-candidate",source,embed:"https://www.youtube-nocookie.com/embed/"+id};
 }
 if(host==="learningapps.org")return {...external,kind:"learningapps",strategy:"integration-candidate"};
 return external;
}
