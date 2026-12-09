import {courseView,mountCourseView} from "./course-view.mjs";
// Mount before the exercise starts. Never move or recreate its DOM.
export function mountSplitAid(layout,exercise,raw){
 if(exercise.parentElement!==layout)throw Error("Exercise must be a direct child");
 const view=courseView(raw);if(!view.source)return null;
 const doc=layout.ownerDocument,aside=doc.createElement("aside"),toggle=doc.createElement("button");
 aside.className="nav-split-aid";aside.hidden=true;aside.setAttribute("aria-label","Aide de cours");
 toggle.type="button";toggle.textContent="Revoir le cours";toggle.setAttribute("aria-expanded","false");
 layout.classList.add("nav-split-layout");exercise.classList.add("nav-split-exercise");
 toggle.className="nav-split-toggle";layout.prepend(toggle);layout.append(aside);
 let mounted=false;
 toggle.addEventListener("click",()=>{
 const open=aside.hidden;
 if(open&&!mounted){mountCourseView(aside,raw);mounted=true;}
 aside.hidden=!open;layout.classList.toggle("nav-split-open",open);
 toggle.setAttribute("aria-expanded",String(open));toggle.textContent=open?"Masquer l’aide de cours":"Revoir le cours";
 });
 return {toggle,aside};
}
