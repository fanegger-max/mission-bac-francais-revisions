// Experimental recommendation policy; never changes completion or mastery.
export function recommendPath(modules,{duration="standard",guidance="guided",completed=new Set(),weakModules=new Set()}={}){
 if(!["short","standard","deep"].includes(duration)||!["guided","intermediate","autonomous"].includes(guidance))throw new Error("Invalid preference");
 const ranked=modules.map((m,i)=>({m,i})).sort((a,b)=>Number(weakModules.has(b.m.id))-Number(weakModules.has(a.m.id))||a.i-b.i);
 return ranked.map(({m})=>{
 const tasks=Array.isArray(m.tasks)?m.tasks:[];
 const stages=tasks.map(t=>({id:t.id,completed:completed.has(m.id+"|"+t.id),recommended:true}));
 if(m.questions?.length)stages.push({id:"test",completed:false,recommended:true});
 if(duration==="short")for(const stage of stages)stage.recommended=stage.id==="test"||(!stage.completed&&(stage.id==="synthese"||stage.id==="exercices"));
 if(duration==="standard")for(const stage of stages)stage.recommended=!stage.completed||stage.id==="test";
 return {moduleId:m.id,duration,guidance:m.differentiatedPractice?.[guidance]?.length?guidance:null,stages,weak:weakModules.has(m.id)};
 });
}
