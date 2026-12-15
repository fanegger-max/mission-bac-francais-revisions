"use strict";
// Print-only clones. Neither the editor nor its saved state is reorganised.
window.MBFFichePrint = (() => {
 const TOLERANCE=1.25;
 const intro=new Set(['oeuvre','extrait','problematique','plan','bilan','ouverture']);
 const profiles=[{name:'standard',size:11,margin:9},{name:'compact',size:11,margin:9},{name:'moderate',size:10.5,margin:7.5}];
 function prepare(editor,host,options={}){
  const template=editor.cloneNode(true);
  template.removeAttribute('id');template.classList.add('paper');
  template.querySelectorAll('.workspace-divider,.workspace-controls,.fold-entry,.screen-only').forEach(n=>n.remove());
  template.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  template.querySelectorAll('[contenteditable]').forEach(n=>n.setAttribute('contenteditable','false'));
  template.querySelectorAll('.entry').forEach(n=>{delete n.dataset.folded;if(!n.querySelector('[data-key]')?.textContent.trim())n.remove()});
  template.querySelector('.columns').removeAttribute('style');
  const brand=document.createElement('div');brand.className='print-brand';brand.textContent='🚀 Mission Bac Français';template.querySelector('.sheet-heading').prepend(brand);
  const originalSource=template.querySelector('[data-key=source]');
  const originalEntries=[...template.querySelectorAll('.entry')];
  const key=n=>n.querySelector('[data-key]').dataset.key;
  const moves=originalEntries.filter(n=>/^m[123]$/.test(key(n)));
  const introductions=originalEntries.filter(n=>intro.has(key(n)));
  const hasSource=!!originalSource.textContent.trim();
  const manualSize=Number(options.size)||11;
  function make(profile,source,entries,{verso=false,sourceColumn=!!source?.textContent,analysisColumn=entries.length>0}={}){
   const page=template.cloneNode(true);page.dataset.printProfile=profile.name;
   page.style.setProperty('--print-size',Math.min(manualSize,profile.size)+'pt');page.style.setProperty('--page-margin',profile.margin+'mm');
   const field=page.querySelector('[data-key=source]');field.replaceChildren(...[...(source||originalSource.cloneNode(false)).childNodes].map(n=>n.cloneNode(true)));
   const analysis=page.querySelector('.analysis'),container=analysis.querySelector('.entry')?.parentElement||analysis.querySelector('h2').nextElementSibling;
   container.replaceChildren(...entries.map(n=>n.cloneNode(true)));
   page.classList.toggle('print-no-source',!sourceColumn);page.classList.toggle('print-no-analysis',!analysisColumn);
   if(verso){page.classList.add('paper-verso');analysis.querySelector('h2').textContent=entries.some(n=>/^m/.test(key(n)))?'Analyse · introduction et conclusion':'Introduction et conclusion'}
   return page;
  }
  function within(node,bounds){
   if(!node.getClientRects().length)return true;
   const r=node.getBoundingClientRect();return r.bottom<=bounds.bottom+TOLERANCE&&r.right<=bounds.right+TOLERANCE&&r.left>=bounds.left-TOLERANCE&&r.top>=bounds.top-TOLERANCE;
  }
  // A wrapped line keeps its trailing space outside the column ("hanging" space). It is
  // invisible: only real characters may count as a horizontal overflow.
  function inkOverflows(node,b){
   const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),range=document.createRange();
   while(walker.nextNode()){
    const n=walker.currentNode;
    for(const word of n.data.matchAll(/\S+/g)){
     range.setStart(n,word.index);range.setEnd(n,word.index+word[0].length);
     for(const r of range.getClientRects())if(r.width&&r.height&&(r.right>b.right+TOLERANCE||r.left<b.left-TOLERANCE))return true;
    }
   }
   return false;
  }
  function fits(page){
   const cols=page.querySelector('.columns'),limit=cols.getBoundingClientRect();
   if(limit.height<1||limit.width<1)return false;
   for(const section of cols.children){
    if(getComputedStyle(section).display==='none')continue;
    if(!within(section,limit))return false;
    const b=section.getBoundingClientRect();
    for(const node of section.querySelectorAll('h2,h3,.entry,.field,[data-key=source]')){
     if(!within(node,b))return false;
     const range=document.createRange();range.selectNodeContents(node);
     let sideways=false;
     for(const r of range.getClientRects())if(r.width&&r.height){
      if(r.bottom>b.bottom+TOLERANCE)return false;
      if(r.right>b.right+TOLERANCE||r.left<b.left-TOLERANCE)sideways=true;
     }
     if(sideways&&inkOverflows(node,b))return false;
    }
   }
   return true;
  }
  function install(pages){host.replaceChildren(...pages);return pages.every(fits)}
  const attempts=[];
  function attempt(profile,duplex,shift=0,share=0){
   const front=duplex?moves.slice(0,moves.length-shift):originalEntries;
   const back=duplex?[...moves.slice(moves.length-shift),...introductions]:[];
   const pages=[make(profile,originalSource,front,{sourceColumn:hasSource,analysisColumn:front.length>0})];
   if(share && hasSource && front.length){pages[0].style.setProperty("--print-text-share",share+"fr");pages[0].style.setProperty("--print-analysis-share",(100-share)+"fr");}
   if(back.length)pages.push(make(profile,null,back,{verso:true,sourceColumn:false,analysisColumn:true}));
   const ok=install(pages);attempts.push({profile:profile.name,pages:pages.length,shift,share,fits:ok});
   return ok?{pages,shift,share,profile:profile.name}:null;
  }
  const mode=options.mode||'auto';let result;
  function tryWidths(profile,duplex,shift=0){
   for(const share of [0,42,52,38,58,34,62]){const candidate=attempt(profile,duplex,shift,share);if(candidate)return candidate}
   return null;
  }
  if(mode==='auto'||mode==='one')result=tryWidths(profiles[0],false)||tryWidths(profiles[1],false)||tryWidths(profiles[2],false);
  if(!result&&mode!=='flow'){
   // Movements stay on the front whenever a slightly tighter layout allows it.
   for(let shifted=0;!result&&shifted<=moves.length;shifted++)for(const profile of profiles)if(!result)result=tryWidths(profile,true,shifted);
  }
  if(!result)result=paginate();
  let line=0;
  for(const page of result.pages){
   const source=page.querySelector('[data-key=source]');source.dataset.printLineStart=String(line);
   options.decorate?.(page);line=Number(source.dataset.printLineEnd)||line;
  }
  const count=result.pages.length;
  const message=count>2||result.flow?'Ta fiche nécessite plusieurs pages pour rester lisible. Tu peux l’imprimer telle quelle.':count===2?'Ta fiche est prête à être imprimée — A4 recto verso.':'Ta fiche est prête à être imprimée — A4 paysage.';
  host.dataset.printPages=String(count);host.dataset.printProfile=result.profile;host.dataset.printShift=String(result.shift||0);
  host.dataset.printAttempts=JSON.stringify(attempts);
  return {...result,count,message,notice:result.shift>1?'Les '+result.shift+' derniers mouvements ont été placés au verso.':result.shift?'Le dernier mouvement a été placé au verso.':'',attempts};

  // Split DOM ranges, preserving inline colours, annotations, verse and speaker roles.
  function units(root){
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);const list=[];let total=0;
   while(walker.nextNode()){const n=walker.currentNode;const length=n.nodeType===Node.TEXT_NODE?n.length:!n.childNodes.length?1:0;if(length){list.push({node:n,start:total,length});total+=length}}
   return {list,total};
  }
  function split(root,offset){
   const {list,total}=units(root);if(offset>=total)return [root.cloneNode(true),root.cloneNode(false)];
   if(offset<=0)return [root.cloneNode(false),root.cloneNode(true)];
   const item=list.find(n=>n.start+n.length>=offset);const n=item.node;
   const container=n.nodeType===Node.TEXT_NODE?n:n.parentNode;
   const position=n.nodeType===Node.TEXT_NODE?offset-item.start:[...n.parentNode.childNodes].indexOf(n)+1;
   const before=document.createRange();before.selectNodeContents(root);before.setEnd(container,position);
   const after=document.createRange();after.selectNodeContents(root);after.setStart(container,position);
   const a=root.cloneNode(false),b=root.cloneNode(false);a.append(before.cloneContents());b.append(after.cloneContents());return [a,b];
  }
  function take(root,apply,page){
   const total=units(root).total;let lo=0,hi=total;
   while(lo<hi){const mid=Math.ceil((lo+hi)/2),[part]=split(root,mid);apply(part);if(fits(page))lo=mid;else hi=mid-1}
   if(!lo)return null;
   // Break between two ideas rather than inside one, unless that would waste most of the page.
   let offset=0,ideaStart=0,ideaIndex=0;[...root.childNodes].forEach((child,i)=>{if(offset&&offset<=lo&&child.dataset?.idea){ideaStart=offset;ideaIndex=i}offset+=child.nodeType===Node.TEXT_NODE?child.length:units(child).total});
   if(lo<total&&ideaStart>lo*.4){const parts=[root.cloneNode(false),root.cloneNode(false)];[...root.childNodes].forEach((n,i)=>parts[i<ideaIndex?0:1].append(n.cloneNode(true)));apply(parts[0]);return parts}
   // Avoid cutting a word at a continuation page when a nearby space is available.
   const item=units(root).list.find(n=>n.start+n.length>=lo);
   if(item?.node.nodeType===Node.TEXT_NODE){const offset=lo-item.start,text=item.node.textContent;if(offset<text.length&&!/\s/.test(text[offset])&&!/\s/.test(text[offset-1])){const prefix=text.slice(Math.max(0,offset-100),offset),match=prefix.match(/\s(?=\S*$)/);if(match){const boundary=item.start+Math.max(0,offset-100)+match.index+1;if(boundary>0)lo=boundary}}}
   const parts=split(root,lo);apply(parts[0]);return parts;
  }
  function paginate(){
   const profile=profiles[2],pages=[];let remaining=hasSource?originalSource.cloneNode(true):null;
   // Keep movements in their original order, followed by introduction/conclusion.
   let queue=[...moves,...introductions].map(n=>n.cloneNode(true));
   do{
    const page=make(profile,null,[],{sourceColumn:!!remaining,analysisColumn:queue.length>0});host.replaceChildren(page);
    const field=page.querySelector('[data-key=source]'),analysis=page.querySelector('.analysis'),container=analysis.querySelector('h2').nextElementSibling;
    let progress=false;
    if(remaining){
     const set=part=>field.replaceChildren(...[...part.childNodes].map(n=>n.cloneNode(true)));
     set(remaining);
     if(fits(page)){remaining=null;progress=true}
     else{const parts=take(remaining,set,page);if(!parts)return natural();remaining=parts[1];progress=true}
    }
    while(queue.length){
     const entry=queue[0];
     if(!pages.length&&moves.length&&intro.has(key(entry)))break; // Introduction and conclusion never start on the front.
     container.append(entry.cloneNode(true));
     if(fits(page)){queue.shift();progress=true;continue}
     container.lastElementChild.remove();
     if(container.children.length)break; // Prefer moving a complete movement to the next page.
     const candidate=entry.cloneNode(true);container.append(candidate);const target=candidate.querySelector('[data-key]');
     const parts=take(entry.querySelector('[data-key]'),part=>target.replaceChildren(...[...part.childNodes].map(n=>n.cloneNode(true))),page);
     if(!parts){container.replaceChildren();if(!progress)return natural();break}
     const next=entry.cloneNode(true);next.querySelector('[data-key]').replaceChildren(...parts[1].childNodes);queue[0]=next;progress=true;break;
    }
    pages.push(page);
    if(!progress)return natural();
   }while(remaining||queue.length);
   install(pages);return {pages,profile:profile.name,shift:0};
  }
  // Last resort: native browser fragmentation, always visible and never clipped.
  function natural(){const page=make(profiles[2],originalSource,[...moves,...introductions]);page.classList.add('print-flow');host.replaceChildren(page);return {pages:[page],flow:true,profile:'flow',shift:0}}
 }
 return {prepare};
})();
