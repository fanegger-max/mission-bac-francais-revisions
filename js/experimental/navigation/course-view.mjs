import {resolveResource} from "./resource-resolver.mjs";
// Experimental read-only view. No HTML from WordPress is injected into the app.
export function courseView(raw){
 const r=resolveResource(raw,"cours");
 if(r.kind!=="wordpress")return {source:r.source,mode:"external",frame:null};
 return {source:r.source,mode:"opt-in-frame",frame:r.source};
}
export function mountCourseView(container,raw){
 const view=courseView(raw);
 if(!view.source)return null;
 const doc=container.ownerDocument;
 const panel=doc.createElement("section");
 const link=doc.createElement("a");
 link.href=view.source;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Ouvrir le cours original (nouvel onglet)";
 panel.append(link);
 if(view.frame){
 const toggle=doc.createElement("button");toggle.type="button";toggle.textContent="Afficher le cours ici";toggle.setAttribute("aria-expanded","false");
 const area=doc.createElement("div");area.hidden=true;
 let frame=null;
 toggle.addEventListener("click",()=>{
 if(frame){frame.remove();frame=null;area.hidden=true;toggle.textContent="Afficher le cours ici";toggle.setAttribute("aria-expanded","false");return;}
 frame=doc.createElement("iframe");frame.title="Cours Mission Bac Français";frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";frame.style.width="100%";frame.style.height="65vh";frame.src=view.frame;
 area.append(frame);area.hidden=false;toggle.textContent="Masquer le cours";toggle.setAttribute("aria-expanded","true");
 });
 const note=doc.createElement("p");note.textContent="Aperçu expérimental : si le cours ne s’affiche pas correctement, utilise le lien original.";
 panel.append(toggle,note,area);
 }
 container.append(panel);return panel;
}
