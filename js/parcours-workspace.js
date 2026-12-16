"use strict";

// Presentation and navigation only. Progress and assessment remain in the main engine.
window.mountRevisionWorkspace = function mountRevisionWorkspace(options) {
  const { parent, chosen, completed, assessments, testStatus, save, renderAssessment,
    onProgress, onSelect, onSheets, planTitle, rimbaudProgress, addRimbaudLink, workProgress } = options;
  const el = (tag, text, into, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    if (into) into.append(node);
    return node;
  };
  const button = (text, into, action, className) => {
    const node = el("button", text, into, className);
    node.type = "button";
    node.onclick = action;
    return node;
  };
  function integratedResource(raw, label, parent, kind="cours") {
    let url; try { url=new URL(raw, location.href); } catch { return; }
    if (!["https:","http:"].includes(url.protocol)) return;
    const wp=url.protocol==="https:"&&["missionbacfrancais.fr","www.missionbacfrancais.fr"].includes(url.hostname);
    const yt=url.protocol==="https:"&&["youtu.be","youtube.com","www.youtube.com"].includes(url.hostname);
    const id=yt?(url.hostname==="youtu.be"?url.pathname.slice(1):url.searchParams.get("v")||url.pathname.match(/^\/embed\/([\w-]{11})$/)?.[1]):null;
    const youtube=typeof id==="string"&&/^[\w-]{11}$/.test(id);
    const box=el("div","",parent,"inline-resource");
    const external=el("a",wp||youtube?"Ouvrir dans un nouvel onglet si nécessaire":label,box);
    external.href=url.href;external.target="_blank";external.rel="noopener noreferrer";
    if(!wp&&!youtube)return;
    const host=el("div","",box,"inline-resource-host");host.hidden=true;
    const toggle=button(label,box,()=>{
      if(!host.hidden){host.replaceChildren();host.hidden=true;toggle.textContent=label;toggle.setAttribute("aria-expanded","false");return;}
      if(kind==="video"&&wp&&/\.(mp4|webm|ogv)$/i.test(url.pathname)){
        const video=el("video","",host);video.controls=true;video.preload="none";video.src=url.href;
      }else{
        const frame=el("iframe","",host);frame.title=label;frame.referrerPolicy="strict-origin-when-cross-origin";frame.allowFullscreen=true;
        frame.setAttribute("sandbox",youtube?"allow-scripts allow-same-origin allow-presentation":"allow-scripts");
        frame.src=youtube?"https://www.youtube-nocookie.com/embed/"+id:url.href;
      }
      host.hidden=false;toggle.textContent="Fermer la ressource";toggle.setAttribute("aria-expanded","true");
    },"resource-button");
    toggle.setAttribute("aria-expanded","false");box.prepend(toggle);box.append(host);
    box.closeResource=()=>{if(!host.hidden)toggle.click()};
  }
  const tasksFor = module => module.tasks || [
    { id: "cours", title: "Relire le cours" },
    { id: "exercices", title: "Faire les exercices" },
    { id: "synthese", title: "Reformuler les points essentiels" }
  ];
  const navKey = "mission-bac-francais-navigation-v1";
  let position = {};
  let navigationProtected = false;
  const navigationStatus = el("p", "", parent, "draft-note");
  navigationStatus.setAttribute("role","status");
  navigationStatus.hidden = true;
  const warnNavigation = message => { navigationStatus.hidden=false; navigationStatus.textContent=message; };
  try { const saved = JSON.parse(localStorage.getItem(navKey) || "{}"); if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw Error("Invalid navigation"); position = saved; } catch { navigationProtected=true; warnNavigation("Position enregistrée inaccessible : elle est conservée. La reprise automatique peut être indisponible."); }
  const remember = () => { if(navigationProtected)return; try { localStorage.setItem(navKey, JSON.stringify(position)); navigationStatus.hidden=true; } catch { warnNavigation("Impossible de sauvegarder ta position dans le parcours."); } };
  if (!position.training || typeof position.training !== "object" || Array.isArray(position.training)) position.training = {};
  function training(module, part) {
    const key = module.id + "|" + part.id;
    const signature = JSON.stringify(part.questionIds.map(id => module.questions.find(question => question.id === id)));
    const state = position.training[key];
    if (!state || state.signature !== signature || !Array.isArray(state.answers)) {
      position.training[key] = { signature, answers: [], done: false };
    }
    return position.training[key];
  }
  function completePart(module, part, done) {
    training(module, part).done = done;
    for (const taskId of new Set(module.learningParts.map(item => item.taskId))) {
      const related = module.learningParts.filter(item => item.taskId === taskId);
      const key = module.id + "|" + taskId;
      if (related.every(item => training(module, item).done)) completed.add(key);
      else if (!done && taskId === part.taskId) completed.delete(key);
    }
    if (module.tasks.some(task => task.id === "exercices") && module.learningParts.every(item => training(module, item).done)) completed.add(module.id + "|exercices");
    else if (!done) completed.delete(module.id + "|exercices");
    remember(); update(); save(); onProgress();
  }

  function renderDifferentiated(module, stageBody, finish) {
    // ERGO-02F: the differentiated practice redraws only its own container, never the step heading,
    // the course aid or the split screen around it.
    const body = el("div", "", stageBody, "differentiated-practice");
    const key = module.id;
    position.differentiated ||= {};
    const state = position.differentiated[key] ||= {level:"guided",history:{},session:null};
    const names = {guided:"Guidé",intermediate:"Intermédiaire",autonomous:"Autonome"};
    const shuffle = a => a.map(x=>({x,n:Math.random()})).sort((a,b)=>a.n-b.n).map(v=>v.x);
    const persist = () => remember();
    function draw() {
      body.replaceChildren();
      el("p","Choisis ton niveau. Chaque séance comporte cinq exercices.",body,"stage-instruction");
      const levels=el("div","",body,"stage-footer");
      for(const level of Object.keys(names)){
        const bank=module.differentiatedPractice[level];
        const done=bank.filter(x=>state.history[x.id]?.score===2).length;
        const b=button(names[level]+" · "+done+"/"+bank.length,levels,()=>{
          if(state.level!==level){state.level=level;state.session=null;persist();draw();}
        },"resource-button");
        b.setAttribute("aria-pressed",String(state.level===level));
      }
      const bank=module.differentiatedPractice[state.level];
      if(!state.session){
        button("Commencer une séance",body,()=>{
          const rank=x=>!state.history[x.id]?0:state.history[x.id].score<2?1:2;
          state.session={ids:shuffle(bank).sort((a,b)=>rank(a)-rank(b)).slice(0,5).map(x=>x.id),answers:[],draft:"",checked:false};
          persist();draw();
        },"next-stage");return;
      }
      const s=state.session, index=s.answers.length;
      if(index>=s.ids.length){
        el("h3","Bilan de ta séance",body);
        el("p",s.answers.filter(x=>x.score===2).length+" / "+s.ids.length+" exercices réussis ou autoévalués comme acquis.",body);
        for(const a of s.answers)el("p",(a.score===2?"Acquis : ":"À revoir : ")+bank.find(x=>x.id===a.id).text,body);
        button("Nouvelle séance",body,()=>{state.session=null;persist();draw();},"next-stage");return;
      }
      const q=bank.find(x=>x.id===s.ids[index]);
      el("h3","Exercice "+(index+1)+" / "+s.ids.length,body);
      const target = state.level==="guided" && q.target ? q.target.replace(/ \(première phrase\)$/, "") : "";
      const at = target ? q.text.toLocaleLowerCase("fr").indexOf(target.toLocaleLowerCase("fr")) : -1;
      const prompt = el("p",at>=0 && module.id==="les-classes-grammaticales" ? (q.answer==="Groupe nominal" ? "Quelle est la nature du groupe de mots en gras ?" : "Quelle est la nature du mot en gras ?") : q.prompt,body,"differentiated-prompt");
      prompt.style.cssText="font-size:1.15rem;font-weight:700;color:#2b2d42;margin:12px 0;";
      const sentence=el("p","",body,"differentiated-sentence");
      if(at>=0){sentence.append(document.createTextNode(q.text.slice(0,at)));el("strong",q.text.slice(at,at+target.length),sentence);sentence.append(document.createTextNode(q.text.slice(at+target.length)));}else sentence.textContent=q.text;
      if(q.source && !/^phrase construite$/i.test(q.source.trim())) el("small",q.source,body);
      if(q.hint && state.level!=="autonomous"){
        const details=el("details","",body);el("summary","Besoin d’un indice ?",details);el("p",q.hint,details);
      }
      const record=score=>{
        const a={id:q.id,score};s.answers.push(a);state.history[q.id]=a;
        s.draft="";s.checked=false;s.choice=null;s.order=null;s.criteriaChecks={};persist();
        if(s.answers.length===s.ids.length)finish();draw();
      };
      if(state.level==="guided"){
        s.order ||= shuffle(q.options);persist();
        const choices=el("div","",body,"differentiated-choices");
        choices.style.cssText="display:flex !important;flex-wrap:wrap !important;gap:12px !important;margin:16px 0 !important;";
        for(const opt of s.order){
          const b=button(opt,choices,()=>{s.choice=opt;s.checked=true;persist();draw();},"resource-button");
          b.style.cssText="flex:1 1 40% !important;width:auto !important;min-width:min(100%,200px) !important;max-width:100% !important;margin:0 !important;white-space:normal !important;padding:9px 14px !important;min-height:42px !important;background:#fff !important;color:#285c98 !important;border:1px solid #b9c9d8 !important;font-size:1rem !important;";
          b.disabled=s.checked;
        }
        if(s.checked){
          el("p",(s.choice===q.answer?"Bonne réponse. ":"À revoir. Réponse attendue : "+q.answer+". ")+q.explanation,body,"stage-instruction");
          button("Exercice suivant",body,()=>record(s.choice===q.answer?2:0),"next-stage");
        }
      }else{
        const input=el("textarea","",body);input.setAttribute("aria-label","Ta réponse");input.rows=5;input.style.width="100%";input.value=s.draft;input.disabled=s.checked;
        input.oninput=()=>{s.draft=input.value;persist();};
        if(!s.checked)button("Comparer avec la correction",body,()=>{if(!s.draft.trim()){input.focus();return;}s.checked=true;persist();draw();},"next-stage");
        else{
          const correctionBox=el("section","",body,"differentiated-correction");
          correctionBox.style.cssText="border:1px solid #b9c9d8;border-left:4px solid #285c98;border-radius:10px;padding:14px 16px;margin:16px 0;";
          el("h4","Correction",correctionBox);el("p",q.correction,correctionBox);
          if(q.criteria?.length){
            const checklist=el("fieldset","",correctionBox);
            checklist.style.cssText="border:0;padding:0;margin:12px 0;min-width:0;";
            el("legend","Les points à vérifier dans ta réponse",checklist).style.fontWeight="700";
            s.criteriaChecks ||= {};
            q.criteria.forEach((criterion,i)=>{
              const row=el("label","",checklist);
              row.style.cssText="display:flex;align-items:flex-start;gap:10px;padding:6px 0;";
              const check=el("input","",row);check.type="checkbox";check.checked=!!s.criteriaChecks[i];
              check.style.cssText="width:16px;height:16px;margin:3px 0 0;flex:0 0 16px;";
              el("span",criterion,row);
              check.onchange=()=>{s.criteriaChecks[i]=check.checked;persist();};
            });
          }else if(q.explanation){el("p",q.explanation,correctionBox);}
          const ratings=el("fieldset","",body,"differentiated-ratings");
          ratings.style.cssText="border:0;padding:0;margin:16px 0;min-width:0;";
          el("legend","Je m’autoévalue",ratings).style.fontWeight="700";
          for(const [label,score] of [["J’ai trouvé toutes les réponses.",2],["Je n’ai trouvé qu’une partie des réponses.",1],["À revoir.",0]]){
            const row=el("label","",ratings);
            row.style.cssText="display:flex;align-items:center;gap:10px;padding:5px 0;cursor:pointer;";
            const radio=el("input","",row);radio.type="radio";radio.name="mbf-rating-"+module.id;radio.value=String(score);radio.checked=s.rating===score;
            radio.style.cssText="width:16px;height:16px;margin:0;flex:0 0 16px;";
            el("span",label,row);
            radio.onchange=()=>{s.rating=score;persist();next.disabled=false;};
          }
          const next=button("Exercice suivant",body,()=>{if(s.rating!=null){const score=s.rating;s.rating=null;record(score);}},"next-stage");
          next.disabled=s.rating==null;
        }
      }
    }
    draw();
  }

  const root = el("section", "", parent, "revision-workspace");
  root.id = "preview";
  const hero = el("div", "", root, "plan-overview");
  const intro = el("div", "", hero);
  el("p", "MON ESPACE DE RÉVISION", intro, "eyebrow");
  el("h2", planTitle || "Un pas après l’autre.", intro);
  el("p", "Choisis une notion, avance à ton rythme et vérifie ce que tu as retenu.", intro, "plan-description");
  const overall = el("div", "", hero, "plan-progress");
  const progressText = el("strong", "", overall);
  const progress = el("progress", "", overall);
  progress.setAttribute("aria-label", "Activités réalisées dans mon parcours");
  el("small", "Activités réalisées · la maîtrise se vérifie avec les mini-tests.", overall);
  const layout = el("div", "", root, "plan-layout");
  const aside = el("aside", "", layout, "plan-sidebar");
  const asideHead = el("div", "", aside, "plan-sidebar-heading");
  el("h3", "Mes notions", asideHead);
  el("span", String(chosen.length), asideHead, "notion-count");
  el("p", "Ton parcours, à ton rythme", aside, "sidebar-caption");
  const list = el("nav", "", aside, "notion-navigation");
  list.setAttribute("aria-label", "Notions de mon parcours");
  const sidebarActions = el("div", "", aside, "sidebar-actions");
  button("Modifier mes notions", sidebarActions, onSelect, "text-button");
  button("Mes fiches de mémorisation", sidebarActions, onSheets, "text-button");
  const work = el("div", "", layout, "plan-work");
  const entries = [];
  let active = null;
  const toolbar = el("div", "", work, "workspace-toolbar");
  const locationLabel = el("p", "", toolbar, "workspace-location");
  const setConcentration = enabled => {
    root.classList.toggle("workspace-concentration", enabled);
    concentration.setAttribute("aria-pressed", String(enabled));
    concentration.textContent = enabled ? "Quitter le mode concentration" : "Mode concentration";
    if(enabled) root.scrollIntoView({block:"start"});
  };
  const concentration = button("Mode concentration", toolbar, () => {
    const enabled = !root.classList.contains("workspace-concentration");
    setConcentration(enabled);
    if(enabled && root.requestFullscreen && !document.fullscreenElement){
      root.requestFullscreen().then(()=>{
        document.addEventListener("fullscreenchange", function exitFocus(){
          if(document.fullscreenElement===root)return;
          document.removeEventListener("fullscreenchange",exitFocus);
          setConcentration(false);
        });
      }).catch(()=>{});
    }else if(!enabled && document.fullscreenElement===root){
      document.exitFullscreen().catch(()=>{});
    }
  }, "secondary-button concentration-toggle");
  root.addEventListener("keydown",event=>{
    if(event.key==="Escape" && root.classList.contains("workspace-concentration") && !document.fullscreenElement)setConcentration(false);
  });
  concentration.setAttribute("aria-pressed", "false");
  locationLabel.setAttribute("aria-live", "polite");
  function updateLocation(entry) {
    if (!entry || entry !== active) return;
    const index = entry.stages.indexOf(entry.current);
    locationLabel.textContent = `Notion ${entries.indexOf(entry)+1} sur ${entries.length} · ${entry.module.title}` + (index >= 0 ? ` · Étape ${index+1} sur ${entry.stages.length} : ${entry.current.label}` : " · Parcours spécifique");
  }

  function update() {
    let total = 0, count = 0;
    for (const entry of entries) {
      const { module, nav, meta, fold, stages } = entry;
      const tasks = tasksFor(module);
      const rimbaud = module.id === "les-cahiers-de-douai";
      const r = rimbaud ? rimbaudProgress() : workProgress?.(module);
      const done = r ? r.done : tasks.filter(task => completed.has(module.id + "|" + task.id)).length;
      const size = r ? r.total : tasks.length;
      count += done; total += size;
      const status = testStatus(module);
      const testLabel = status ? "Mini-test : " + status.score + "/" + status.total : assessments.has(module.id) ? "Mini-test en cours" : "Mini-test à faire";
      meta.textContent = r ? `${done}/${size} étapes réalisées` : `${done}/${size} activités · ${testLabel}`;
      const finished = done === size && (r ? r.done === r.total : !!status);
      fold.dataset.done = String(finished);
      nav.dataset.done = String(finished);
      entry.marker.textContent = finished ? "✓" : String(entries.indexOf(entry) + 1).padStart(2, "0");
      for (const stage of stages) {
        const checked = stage.part ? training(module, stage.part).done : stage.id === "test" ? !!status : completed.has(module.id + "|" + stage.id);
        stage.nav.dataset.done = String(checked);
        stage.nav.setAttribute("aria-label", stage.label + (checked ? ", terminé" : "") + (stage === entry.current ? ", étape affichée" : ""));
        stage.marker.textContent = checked ? "✓" : String(stages.indexOf(stage) + 1);
      }
    }
    progress.max = total || 1; progress.value = count;
    progressText.textContent = `${count} / ${total} activités réalisées`;
  }

  function activate(entry, focus = false) {
    active = entry;
    for (const other of entries) {
      other.fold.hidden = other !== entry;
      other.nav.setAttribute("aria-current", other === entry ? "step" : "false");
    }
    entry.fold.open = true;
    position.module = entry.module.id;
    updateLocation(entry);
    remember();
    if (focus) { entry.title.focus({ preventScroll: true }); entry.fold.scrollIntoView({ block: "start", behavior: "auto" }); }
  }

  function showStage(entry, stage, focus = false) {
    entry.current = stage;
    updateLocation(entry);
    for (const item of entry.stages) {
      if(item !== stage) item.panel.querySelectorAll(".inline-resource").forEach(box=>box.closeResource?.());
      item.panel.hidden = item !== stage;
      item.nav.setAttribute("aria-pressed", String(item === stage));
      item.nav.setAttribute("aria-controls", item.panel.id);
    }
    position.stages = position.stages && typeof position.stages === "object" ? position.stages : {};
    position.stages[entry.module.id] = stage.id;
    remember(); update();
    if (focus) {
      stage.nav.scrollIntoView({ block: "nearest", inline: "nearest" });
      stage.title.focus({ preventScroll: true });
    }
  }

  function addRecall(task, module, panel) {
    const recall = el("div", "", panel, "recall-workspace");
    el("p", "Tu as travaillé la notion : essaie maintenant de retrouver les idées essentielles sans regarder le cours. Compare ensuite tes réponses aux corrections et repère ce qui reste à consolider.", recall, "stage-instruction");
    const progress = el("p", "", recall, "recall-attempt-progress");
    progress.setAttribute("aria-live", "polite");
    const nav = el("nav", "", recall, "recall-navigation");
    nav.setAttribute("aria-label", "Questions de reformulation");
    const cards = [];
    const storageKey = "mission-bac-francais-recall-v1";
    const note = el("p", "", recall, "draft-note");
    note.setAttribute("role", "status");
    const identity = question => JSON.stringify([module.id, task.id, question.id ?? null, question.prompt, question.answer]);
    const identities = task.recall.map(identity);
    const readDrafts = () => {
      const raw = localStorage.getItem(storageKey);
      const data = raw === null ? {} : JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Invalid drafts");
      return data;
    };
    let saved = {};
    try { saved = readDrafts(); note.textContent = "Les réponses sont sauvegardées sur cet appareil."; }
    catch { note.textContent = "Sauvegarde inaccessible. Conserve une copie de tes réponses."; }
    const saveField = (key, value) => {
      try {
        const data = readDrafts();
        data[key] = value;
        localStorage.setItem(storageKey, JSON.stringify(data));
        note.textContent = "Brouillon sauvegardé sur cet appareil.";
      } catch { note.textContent = "Sauvegarde impossible. Copie ta réponse avant de quitter."; }
    };
    const resumeKey = JSON.stringify([module.id, task.id]);
    const resumeIndex = () => {
      const key = position.recallCursor?.[resumeKey];
      const index = identities.indexOf(key);
      return index >= 0 && identities.lastIndexOf(key) === index ? index : 0;
    };
    const choose = (index, focus = false) => {
      cards.forEach((card, i) => { card.panel.hidden = i !== index; card.button.setAttribute("aria-pressed", String(i === index)); });
      counter.textContent = `Question ${index + 1} sur ${cards.length}`;
      previous.disabled = index === 0;
      next.disabled = index === cards.length - 1;
      current = index;
      if (focus && identities.filter(key => key === identities[index]).length === 1) {
        if (!position.recallCursor || typeof position.recallCursor !== "object" || Array.isArray(position.recallCursor)) position.recallCursor = {};
        position.recallCursor[resumeKey] = identities[index];
        remember();
      }
      if (focus) cards[index].field.focus({ preventScroll: true });
    };
    for (const [index, question] of task.recall.entries()) {
      const select = button(String(index + 1), nav, () => choose(index, true));
      select.setAttribute("aria-label", `Question ${index + 1} : ${question.prompt}`);
      const card = el("div", "", recall, "recall-card");
      const label = el("label", question.prompt, card, "recall-prompt");
      const field = el("textarea", "", label);
      field.rows = 4; field.placeholder = "J’explique avec mes propres mots…";
      const correction = el("details", "", card, "recall-correction");
      el("summary", "Comparer avec la correction", correction);
      el("p", question.answer, correction);
      el("small", "Cette proposition t’aide à comparer. Ta réponse rédigée n’est pas évaluée automatiquement.", correction);
      cards.push({ panel: card, button: select, field });
      const key = identities[index];
      const unique = identities.filter(item => item === key).length === 1;
      if (unique && typeof saved[key] === "string") field.value = saved[key];
      field.addEventListener("input", () => {
        updateAttempts();
        if (unique) saveField(key, field.value);
        else note.textContent = "Question identique en double : copie ta réponse avant de quitter.";
      });
    }
    const controls = el("div", "", recall, "recall-controls");
    const previous = button("Précédente", controls, () => choose(current - 1, true), "secondary-button");
    const counter = el("span", "", controls);
    const next = button("Suivante", controls, () => choose(current + 1, true), "secondary-button");
    function updateAttempts(){
      const count = cards.filter(card => card.field.value.trim()).length;
      progress.textContent = count + " / " + cards.length + " réponses rédigées (non évaluées)";
    }
    let current = 0;
    if (cards.length) choose(resumeIndex());
    updateAttempts();

  }

  function addPractice(module, part, parent, onChange) {
    const state = training(module, part);
    const box = el("div", "", parent, "part-practice");
    el("h5", `À toi : ${part.questionIds.length} questions sur cette partie`, box);
    el("p", "Essaie sans regarder le cours, puis lis chaque explication. Cet entraînement prépare le mini-test général.", box, "stage-instruction");
    const checks = [];
    for (const [index, id] of part.questionIds.entries()) {
      const question = module.questions.find(item => item.id === id);
      const card = el("fieldset", "", box, "quiz-options practice-question");
      el("legend", `Question ${index + 1}`, card);
      el("p", question.prompt, card, "quiz-prompt");
      // Aide réservée à l’entraînement, jamais au mini-test.
      void import("./glossaire/panneau.mjs").then(m=>{if(card.isConnected)m.installerAideContextuelle(card,question.id)}).catch(()=>{});
      const options = [question.answer, ...question.distractors];
      for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
      let choice = null;
      const radios = [];
      for (const option of options) {
        const label = el("label", "", card, "choice");
        const radio = el("input", "", label);
        radio.type = "radio"; radio.name = `practice-${module.id}-${part.id}-${index}`; radio.value = option;
        el("span", option, label); radios.push(radio);
        radio.onchange = () => { choice = option; validate.disabled = false; };
      }
      const feedback = el("div", "", card);
      feedback.setAttribute("role", "status");
      const validate = button("Vérifier cette réponse", card, () => {
        if (choice === null) return;
        state.answers[index] = choice;
        remember(); reveal(choice); onChange();
      });
      validate.disabled = true;
      function reveal(answer) {
        const correct = answer === question.answer;
        feedback.replaceChildren();
        feedback.className = "quiz-feedback " + (correct ? "correct" : "retry");
        el("strong", correct ? "Bonne réponse" : "Ce point est à revoir", feedback);
        if (!correct) el("p", "Réponse attendue : " + question.answer, feedback);
        el("p", question.explanation, feedback);
        for (const radio of radios) { radio.disabled = true; radio.checked = radio.value === answer; }
        validate.hidden = true;
        const retry = button("Réessayer cette question", feedback, () => {
          state.answers[index] = null;
          completePart(module, part, false);
          for (const radio of radios) { radio.disabled = false; radio.checked = false; }
          choice = null; validate.hidden = false; validate.disabled = true;
          feedback.replaceChildren(); onChange();
        }, "secondary-button");
      }
      const saved = state.answers[index];
      if (options.includes(saved)) reveal(saved);
      checks.push(() => options.includes(state.answers[index]));
    }
    return () => checks.every(check => check());
  }

  function addPracticePart(module, part, parent) {
    let ready = () => false;
    const refreshCompletion = () => {
      if (!checkbox) return;
      checkbox.disabled = !ready();
      checkbox.checked = training(module, part).done;
      reminder.textContent = ready() ? "Prends le temps de relire les explications, puis indique que tu as terminé." : "Vérifie chaque réponse avant de terminer cette partie. Tu peux aussi poursuivre et y revenir.";
    };
    let checkbox = null, reminder = null;
    ready = addPractice(module, part, parent, refreshCompletion);
    const footer = el("div", "", parent, "stage-footer");
    const checkArea = el("div", "", footer);
    const label = el("label", "", checkArea, "task-completion");
    checkbox = el("input", "", label); checkbox.type = "checkbox";
    el("span", "J’ai revu cette partie et corrigé mes réponses", label);
    checkbox.onchange = () => { if (ready()) completePart(module, part, checkbox.checked); };
    reminder = el("small", "", checkArea, "part-completion-note");
    refreshCompletion();
    return footer;
  }

  for (const [index, module] of chosen.entries()) {
    const nav = button("", list, () => activate(entry, true), "notion-link");
    const marker = el("span", String(index + 1).padStart(2, "0"), nav, "notion-marker");
    const navText = el("span", "", nav, "notion-label");
    el("strong", module.title, navText);
    const meta = el("small", "", navText);
    const fold = el("details", "", work, "revision-step notion-workspace");
    fold.id = "revision-" + module.id; fold.open = true;
    el("summary", module.title, fold, "notion-print-title");
    const heading = el("div", "", fold, "notion-heading");
    el("p", module.category + (module.group ? " / " + module.group : ""), heading, "eyebrow");
    const title = el("h3", module.title, heading);
    title.tabIndex = -1;
    el("p", module.objective || "Revoir les connaissances essentielles de cette notion.", heading, "notion-objective");
    const entry = { module, nav, marker, meta, fold, title, stages: [], current: null };
    entries.push(entry);
    fold.updateRevisionSummary = update;
    fold.activateRevision = () => activate(entry, true);

    if (module.id === "les-cahiers-de-douai") {
      const card = el("div", "", fold, "stage-body work-entry-card");
      el("h4", "Explore l’œuvre, thème par thème", card);
      el("p", "Retrouve les lectures guidées, les mini-tests et les fiches de mémorisation dans ton espace consacré à Rimbaud.", card);
      const actions = el("div", "", card, "work-entry-actions");
      addRimbaudLink(actions);
      const custom = addRimbaudLink(actions);
      custom.textContent = "Choisir mes thèmes";
      custom.href = "./parcours-rimbaud.html?mode=personnalise";
      const vocab = el("a", "Travailler le vocabulaire", actions, "resource-button work-vocabulary-link");
      vocab.href = "./vocabulaire-rimbaud.html";
      continue;
    }

    if (/^oeuvres\b/i.test(module.category.replace(/œ/gi, "oe"))) {
      fold.classList.add("work-specific-layout");
      const card = el("div", "", fold, "stage-body work-entry-card");
      el("h4", "Mon parcours de lecture, de révision et de mémorisation", card);
      el("p", "Choisis tes thèmes. Pour chacun : revois le cours, fais le mini-test et travaille la fiche de mémorisation. Termine par un défi transversal.", card);
      const actions = el("div", "", card, "work-entry-actions");
      for (const [label, custom] of [["Accéder au parcours de l’œuvre", false], ["Choisir mes thèmes", true]]) {
        const link = el("a", label, actions, "resource-button");
        link.href = "./parcours-oeuvres.html?oeuvre=" + encodeURIComponent(module.id) + (custom ? "&mode=personnalise" : "");
      }
      if (module.id === "on-ne-badine-pas-avec-l-amour") {
        const vocab = el("a", "Travailler le vocabulaire", actions, "resource-button work-vocabulary-link");
        vocab.href = "./vocabulaire-musset.html";
      }
      if (module.id === "entretiens-sur-la-pluralite-des-mondes") {
        const vocab = el("a", "Travailler le vocabulaire", actions, "resource-button work-vocabulary-link");
        vocab.href = "./vocabulaire-fontenelle.html";
      }
      const resources = el("details", "", card, "extra-practice");
      el("summary", "Mes autres ressources pour cette œuvre", resources);
      for (const task of tasksFor(module).filter(task => task.url)) {
        const link = el("a", task.title, resources); link.href = task.url; link.target = "_blank"; link.rel = "noopener noreferrer";
        el("br", "", resources);
      }
      continue;
    }

    const tabs = el("nav", "", fold, "stage-navigation");
    tabs.setAttribute("aria-label", "Étapes pour " + module.title);
    const tasks = tasksFor(module);
    const hasTest = Array.isArray(module.questions) && module.questions.length >= 5;
    const integratedPractice = module.practiceInExerciseStep && module.learningParts?.length;
    const multipart = !integratedPractice && Array.isArray(module.learningParts) && module.learningParts.length > 0;
    const courseVideo = integratedPractice ? tasks.find(task => task.id === "video") : null;
    tabs.dataset.multipart = String(multipart);
    const normalStep = task => ({ id: task.id, task, label: ({ cours: "Le cours", video: "La vidéo", exercices: "Je m’entraîne", synthese: "De mémoire" })[task.id] || task.title });
    const steps = multipart ? [
      ...module.learningParts.map(part => ({ id: "part-" + part.id, part, label: part.title })),
      ...(hasTest ? [{ id: "test", label: "Mon mini-test" }] : []),
      ...tasks.filter(task => task.recall?.length || task.id === "synthese").map(normalStep)
    ] : [...tasks.filter(task => task !== courseVideo).map(normalStep), ...(hasTest ? [{ id: "test", label: "Mon mini-test" }] : [])];
    // ERGO-02B: a notion without a practice step receives one as soon as an interactive exercise is attached to it.
    if (!steps.some(step => step.id === "exercices") && window.MBFExercices?.attachedTo(module.id).length) {
      const at = steps.findIndex(step => step.id === "synthese" || step.task?.recall?.length);
      steps.splice(at < 0 ? steps.length : at, 0, { id: "entrainement", label: "Je m’entraîne", title: "Je m’entraîne sur la notion" });
    }
    for (const [stepIndex, step] of steps.entries()) {
      const panel = el("div", "", fold, "stage-panel");
      panel.id = `stage-${module.id}-${step.id}`;
      const stageNav = button("", tabs, () => showStage(entry, stage, true), "stage-tab");
      // ERGO-02C: one colour per kind of work. Course parts (rimes, rythme) are course; the figures-of-style steps mix
      // course and exercises; citations are memorised; oral, atelier and any other activity are analysis work (terracotta).
      const stageKind = step.part || ["construction","mots","images","attenuation"].includes(step.id) ? "mixed" : step.id === "synthese" || step.id === "citations" || step.task?.recall?.length ? "memory" : ["cours","video","rimes","rythme"].includes(step.id) ? "course" : ["exercices","entrainement","test"].includes(step.id) ? "practice" : "analysis";
      stageNav.dataset.ergoKind = stageKind;
      panel.dataset.ergoKind = stageKind;
      const stageMarker = el("span", String(stepIndex + 1), stageNav, "stage-marker");
      el("span", step.label, stageNav);
      const body = el("div", "", panel, "stage-body");
      const stageHeading = el("div", "", body, "stage-heading");
      const stageEyebrow = el("p", `ÉTAPE ${stepIndex + 1} SUR ${steps.length}`, stageHeading, "eyebrow");
      // ERGO-02D: estimated duration of the step (adjustable policy js/experimental/navigation/duration-policy.mjs).
      void import("./experimental/navigation/duration-policy.mjs").then(({ durationSettings, estimateDuration }) => {
        const settings = durationSettings(), type = step.part ? null : step.task?.recall?.length || step.id === "synthese" ? "synthese" : step.id === "entrainement" ? "exercices" : step.id;
        const minutes = step.part ? estimateDuration({}, "cours", settings).minutes + estimateDuration({}, "exercices", settings).minutes : estimateDuration(step.task || {}, type, settings).minutes;
        if (stageEyebrow.isConnected && minutes) { stageEyebrow.textContent += ` · ENVIRON ${minutes} MIN`; stageEyebrow.dataset.minutes = String(minutes); }
      }).catch(() => {});
      const stageTitle = el("h4", step.part ? step.part.title : step.task ? step.task.title : step.title || "À toi de jouer !", stageHeading);
      stageTitle.tabIndex = -1;
      const stage = { ...step, panel, nav: stageNav, marker: stageMarker, title: stageTitle };
      entry.stages.push(stage);
      if (step.id === "exercices" || step.id === "entrainement" || step.id === "synthese" || step.task?.recall?.length) {
        const links = (integratedPractice && step.id === "exercices" ? module.learningParts : []).map(part => ({title:part.title,url:part.url}));
        links.push(...tasks.filter(task => ["cours","video"].includes(task.id)));
        const valid = [], seen = new Set();
        for (const resource of links) {
          if (!resource.url) continue;
          try {
            const url = new URL(resource.url, window.location.href);
            if (!["http:","https:"].includes(url.protocol) || seen.has(url.href)) continue;
            seen.add(url.href); valid.push({title:resource.title || "Revoir le cours",url:url.href});
          } catch {}
        }
        if (valid.length) {
          const aid = el("details", "", body, "workspace-resource-aid");
          el("summary", "Besoin de revoir le cours ?", aid);
          el("p", "Consulte uniquement la ressource utile. Ton activité reste ouverte ici.", aid);
          for (const resource of valid) {
            integratedResource(resource.url,resource.title,aid);
          }
        }
      }
      if (step.part) {
        const part = step.part;
        el("p", "Consulte le cours de cette partie, puis entraîne-toi. Tu peux garder le cours ouvert à côté des questions.", body, "stage-instruction");
        const aid=el("section","",body,"workspace-resource-aid part-revision-course");
        el("h5","Je révise — Le cours",aid);
        if(part.url) integratedResource(part.url,"Ouvrir le cours de cette partie",aid);
        else el("p","Le lien vers le cours de cette partie reste à renseigner.",aid);
        el("h5","Je m’entraîne",body);
        const footer = addPracticePart(module, part, body);
        if (stepIndex + 1 < steps.length) button(steps[stepIndex + 1].id === "test" ? "Passer au mini-test général" : "Partie suivante", footer, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
      } else if (step.task?.id === "exercices" && integratedPractice) {
        for (const part of module.learningParts) {
          el("h5", part.title, body);
          addPracticePart(module, part, body);
        }
        const footer = el("div", "", panel, "stage-footer");
        if (stepIndex + 1 < steps.length) button("Étape suivante", footer, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
      } else if (step.task?.id === "exercices" && module.differentiatedPractice) {
        renderDifferentiated(module, body, () => { completed.add(module.id + "|exercices"); update(); save(); onProgress(); });
        const footer = el("div", "", panel, "stage-footer");
        if (stepIndex + 1 < steps.length) button("Étape suivante", footer, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
      } else if (step.task) {
        const task = step.task;
        if (module.status === "preview") el("p", "Cette activité est en préparation. Tu peux poursuivre les autres étapes.", body, "stage-instruction");
        if (task.recall?.length) addRecall(task, module, body);
        else {
          const instructions = {
            cours: "Repère les idées essentielles et les exemples. Quand tu es prêt, reviens ici pour poursuivre.",
            video: "Regarde la vidéo à ton rythme. Tu peux faire une pause et revoir les passages utiles.",
            exercices: "Mets la notion en pratique, puis prends le temps de comprendre la correction.",
            synthese: "Ferme tes ressources et reformule les idées importantes avec tes propres mots."
          };
          el("p", instructions[task.id] || "Prends le temps de réaliser cette activité avant de poursuivre.", body, "stage-instruction");
          if (task.url) {
            try {
              const url = new URL(task.url, location.href);
              if (["https:", "http:"].includes(url.protocol)) {
                const resource = el("div", "", body, "resource-card");
                const icon = el("span", ({ cours: "Aa", video: "▷", exercices: "✎" })[task.id] || "↗", resource, "resource-icon");
                icon.setAttribute("aria-hidden", "true"); window.MBFIcones?.poser(icon, "ressource");
                const copy = el("div", "", resource);
                el("strong", ({ cours: "Comprendre l’essentiel", video: "Voir la notion autrement", exercices: "Passer à la pratique" })[task.id] || "Ma ressource", copy);
                el("small", ["cours","video"].includes(task.id)?"Consulte la ressource ici lorsque son intégration est possible.":"Ton parcours reste ici.", copy);
                if(["cours","video"].includes(task.id)) integratedResource(url.href,task.id==="video"?"Regarder la vidéo":"Ouvrir le cours",body,task.id);
                else {const link=el("a","Ouvrir la ressource",resource,"resource-button");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";}
                const help = el("details", "", body, "workspace-resource-aid");
                el("summary", "La ressource ne s’ouvre pas ?", help);
                el("p", "Essaie de rouvrir le lien. Si le problème persiste, poursuis ton parcours sans cocher cette activité comme terminée. Tu pourras y revenir plus tard.", help);
                const retry = el("a", "Réessayer d’ouvrir la ressource", help);
                retry.href = url.href; retry.target = "_blank"; retry.rel = "noopener noreferrer";
              } else { el("p", "Adresse non prise en charge. Tu peux poursuivre sans valider cette activité.", body, "stage-instruction"); }
            } catch { el("p", "Adresse de ressource invalide. Tu peux poursuivre sans valider cette activité.", body, "stage-instruction"); }
          }
        }
        const footer = el("div", "", panel, "stage-footer");
        if (task.id === "cours" && courseVideo) {
          integratedResource(courseVideo.url,"Regarder la vidéo",body,"video");
          const videoLabel = el("label", "", footer, "task-completion");
          const videoCheck = el("input", "", videoLabel);
          videoCheck.type = "checkbox";
          const videoKey = module.id + "|video";
          videoCheck.checked = completed.has(videoKey);
          el("span", "J’ai regardé la vidéo", videoLabel);
          videoCheck.onchange = () => {
            if (videoCheck.checked) completed.add(videoKey); else completed.delete(videoKey);
            update(); save(); onProgress();
          };
        }
        const label = el("label", "", footer, "task-completion");
        const checkbox = el("input", "", label);
        checkbox.type = "checkbox";
        checkbox.checked = completed.has(module.id + "|" + task.id);
        el("span", task.recall?.length ? "J’ai répondu et comparé mes réponses" : "J’ai terminé cette activité", label);
        checkbox.onchange = () => {
          const key = module.id + "|" + task.id;
          if (checkbox.checked) completed.add(key); else completed.delete(key);
          update(); save(); onProgress();
        };
        if (stepIndex + 1 < steps.length) button("Étape suivante", footer, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
      } else if (step.id === "entrainement") {
        // ERGO-02B: practice step made only of interactive exercises (mounted below).
        el("p", "Mets la notion en pratique avec les exercices proposés, puis prends le temps de comprendre la correction.", body, "stage-instruction");
        const footer = el("div", "", panel, "stage-footer");
        if (stepIndex + 1 < steps.length) button("Étape suivante", footer, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
      } else {
        el("p", "Cinq questions pour faire le point. Tes erreurs t’aideront à savoir quoi revoir.", body, "stage-instruction");
        renderAssessment(module, body);
        const afterTest = el("div", "", panel, "stage-footer");
        button("Revoir mes activités", afterTest, () => showStage(entry, entry.stages[0], true), "secondary-button");
        if (multipart && steps[stepIndex + 1]) button("Tout reprendre de mémoire", afterTest, () => showStage(entry, entry.stages[stepIndex + 1], true), "next-stage");
        else button("Mes fiches de mémorisation", afterTest, onSheets, "next-stage");
        if (multipart && module.additionalResources?.length) {
          const extra = el("details", "", body, "extra-practice");
          el("summary", "Pour aller plus loin (facultatif)", extra);
          for (const resource of module.additionalResources) { const link = el("a", resource.title, extra); link.href = resource.url; link.target = "_blank"; link.rel = "noopener noreferrer"; }
        }
      }
      if(step.id==="exercices" && module.id==="la-phrase-complexe" && ["localhost","127.0.0.1","[::1]"].includes(location.hostname) && new URLSearchParams(location.search).get("recette")==="gram04"){
        const preview=el("section","",body,"socle-training-preview");
        el("h3","Choisis ta compétence",preview);
        el("p","Mode recette : seul GRAM-04 est disponible. Les résultats ne sont pas enregistrés dans le parcours.",preview);
        const menu=el("div","",preview);
        const open=el("button","Identifier la nature des subordonnées — 3 séries",menu);
        open.type="button";open.style.cssText="background:#dfebdd;color:#345a40;border:1px solid #83a889;border-radius:12px;padding:12px;width:100%;text-align:left;font-weight:700";
        const panel=el("div","",preview);panel.hidden=true;
        const back=el("button","Retour aux compétences",panel);back.type="button";
        back.addEventListener("click",()=>{panel.hidden=true;menu.hidden=false;open.focus();});
        open.addEventListener("click",()=>{
          menu.hidden=true;panel.hidden=false;
          if(!panel.querySelector("iframe")){
            const frame=el("iframe","",panel);
            frame.title="Prototype GRAM-04 — trois séries";
            frame.setAttribute("sandbox","allow-scripts");
            frame.style.cssText="width:100%;height:75vh;border:1px solid #d5deea;border-radius:12px";
            frame.src="./js/experimental/socle/gram04-preview-v3.html";
          }
          back.focus();
        });
      }
      if((step.id==="exercices"||step.id==="entrainement") && window.MBFExercices){
        // ERGO-02B: the interactive exercises attached to this notion, after the existing exercises (never instead).
        window.MBFExercices.mount(el("div","",body,"exo-host"),module.id);
      }
      if(step.id==="exercices"){
        const source=options.trainingSource;
        if(source?.integrated && source.registry instanceof Map){
          const host=el("div","",body,"socle-training-host");
          import("./experimental/socle/training-view.mjs").then(({mountTrainingGroups})=>{
            if(!host.isConnected)return;
            if(!mountTrainingGroups(host,module.id,source.integrated,source.registry))host.remove();
          }).catch(()=>host.remove());
        }
      }
      if(step.part || step.id==="exercices" || step.id==="entrainement"){ // ERGO-02C: split screen also beside the interactive series
        const aids=Array.from(body.children).filter(node=>node.classList.contains("workspace-resource-aid")&&node.querySelector(".inline-resource"));
        if(aids.length){
          const layout=el("div","",body,"inline-split-layout");
          const exercise=el("div","",layout,"inline-split-exercise");
          const aside=el("aside","",layout,"inline-split-aside");
          for(const node of Array.from(body.children))if(node!==layout&&node!==stageHeading&&!aids.includes(node))exercise.append(node);
          for(const aid of aids)aside.append(aid);
          const sync=()=>{layout.classList.toggle("aid-open",aids.some(aid=>aid.tagName==="DETAILS"?aid.open:!!aid.querySelector(".inline-resource-host:not([hidden])")));for(const aid of aids)if(aid.tagName==="DETAILS"&&!aid.open)aid.querySelectorAll(".inline-resource").forEach(box=>box.closeResource?.());};
          for(const aid of aids){aid.addEventListener("toggle",sync);aid.addEventListener("click",sync);}
          sync();
        }
      }
    }
    for (const [index, stage] of entry.stages.entries()) {
      if (index === 0) continue;
      const controls = el("div", "", stage.panel, "stage-back-navigation");
      button("Étape précédente", controls, () => showStage(entry, entry.stages[index-1], true), "secondary-button");
    }
    const remembered = position.stages?.[module.id];
    const firstPending = entry.stages.find(stage => stage.part ? !training(module, stage.part).done : stage.id === "test" ? !testStatus(module) : !completed.has(module.id + "|" + stage.id));
    const initial = entry.stages.find(stage => stage.id === remembered) || firstPending || entry.stages[0];
    if (initial) showStage(entry, initial);
  }

  const bottom = el("div", "", work, "notion-footer");
  const previous = button("Notion précédente", bottom, () => {
    const index = entries.indexOf(active); if (index > 0) activate(entries[index - 1], true);
  }, "secondary-button");
  const positionText = el("span", "", bottom);
  const next = button("Notion suivante", bottom, () => {
    const index = entries.indexOf(active); if (index + 1 < entries.length) activate(entries[index + 1], true);
  }, "secondary-button");
  const baseActivate = activate;
  activate = function (entry, focus = false) {
    baseActivate(entry, focus);
    const index = entries.indexOf(entry);
    previous.disabled = index === 0; next.disabled = index === entries.length - 1;
    positionText.textContent = `Notion ${index + 1} sur ${entries.length}`;
  };
  bottom.hidden = entries.length < 2;
  const balance = el("details", "", root, "plan-balance");
  const summary = el("summary", "Voir mon bilan de parcours", balance);
  summary.className = "balance-toggle";
  const finish = el("section", "", balance, "finish-panel"); finish.id = "finish-host";
  button("Voir mon bilan", sidebarActions, () => { balance.open = true; balance.scrollIntoView({ block: "start" }); }, "text-button");
  el("p", "Ta progression est enregistrée dans ce navigateur lorsque le stockage local est disponible. Les activités cochées décrivent ton travail ; les mini-tests t’aident à évaluer tes connaissances.", root, "plan-storage-note");
  const initial = entries.find(entry => entry.module.id === position.module) || entries.find(entry => entry.fold.dataset.done !== "true") || entries[0];
  update();
  if (initial) activate(initial);
  return root;
};
