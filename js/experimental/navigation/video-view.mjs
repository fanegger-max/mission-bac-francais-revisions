import {resolveResource} from "./resource-resolver.mjs";
// Only explicitly supplied catalogue resources; no discovery or automatic publication.
export function videoView(raw){
 const r=resolveResource(raw,"video");
 if(r.kind==="youtube")return {source:r.source,mode:"youtube",embed:r.embed};
 if(r.kind==="wordpress-video"&&/\.(mp4|webm|ogv)(?:\?[^#]*)?$/i.test(r.source))return {source:r.source,mode:"native",embed:r.source};
 return {source:r.source,mode:"external",embed:null};
}
export function mountVideoView(container,raw){
 const v=videoView(raw);if(!v.source)return null;
 const doc=container.ownerDocument,panel=doc.createElement("section");
 const link=doc.createElement("a");link.href=v.source;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Ouvrir la vidéo originale (nouvel onglet)";panel.append(link);
 if(v.embed){
 const toggle=doc.createElement("button");toggle.type="button";toggle.textContent="Afficher le lecteur";toggle.setAttribute("aria-expanded","false");
 let player=null;
 toggle.addEventListener("click",()=>{
 if(player){player.remove();player=null;toggle.textContent="Afficher le lecteur";toggle.setAttribute("aria-expanded","false");return;}
 player=doc.createElement(v.mode==="youtube"?"iframe":"video");
 player.style.width="100%";player.style.aspectRatio="16 / 9";
 if(v.mode==="youtube"){player.title="Vidéo pédagogique";player.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation");player.referrerPolicy="strict-origin-when-cross-origin";player.allowFullscreen=true;}
 else{player.controls=true;player.preload="none";}
 player.src=v.embed;panel.append(player);toggle.textContent="Fermer le lecteur";toggle.setAttribute("aria-expanded","true");
 });
 panel.append(toggle);
 }
 container.append(panel);return panel;
}
