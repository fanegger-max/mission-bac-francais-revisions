import {resolveResource} from "./resource-resolver.mjs";
import {courseView} from "./course-view.mjs";
import {videoView} from "./video-view.mjs";
export function checkTransitions(modules,source,html){
 new Function(source);
 const rows=modules.flatMap(x=>[...(x.tasks||[]),...(x.learningParts||[]),...(x.additionalResources||[])]).filter(x=>x.url);
 const checks={catalogue:rows.length>0&&rows.every(r=>resolveResource(r.url,r.id).source===r.url),anchor:courseView("https://missionbacfrancais.fr/a/#b").frame.endsWith("#b"),unsafe:courseView("javascript:alert(1)").source===null,foreign:courseView("https://missionbacfrancais.fr.evil.test/a").frame===null,youtube:videoView("https://youtu.be/dikk7_8Xzmc").mode==="youtube",native:videoView("https://missionbacfrancais.fr/a.mp4").mode==="native",videoAnchor:videoView("https://missionbacfrancais.fr/a/#video").mode==="external",fallback:source.includes("La ressource ne s’ouvre pas ?"),recall:source.includes("réponses rédigées (non évaluées)"),cache:html.includes("parcours-workspace.js?v=nav06g"),concentration:source.includes('root.classList.toggle("workspace-concentration")')};
 const failed=Object.keys(checks).filter(k=>!checks[k]);if(failed.length)throw Error(failed.join(", "));
 return {checks,rows:rows.length};
}
