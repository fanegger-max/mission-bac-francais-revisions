import {durationSettings} from "./duration-policy.mjs";
// Pure configuration lifecycle; persistence and authorization belong to the server.
export function initialConfig(settings={}){
 return {schemaVersion:1,revision:0,published:{revision:0,settings:durationSettings(settings)},draft:null,history:[]};
}
function assertRevision(state,expected){if(state.revision!==expected)throw Error("Configuration conflict");}
export function saveDraft(state,settings,expected){
 assertRevision(state,expected);
 return {...state,revision:state.revision+1,draft:durationSettings(settings)};
}
export function publishDraft(state,expected){
 assertRevision(state,expected);
 if(!state.draft)throw Error("No draft");
 const revision=state.revision+1;
 return {...state,revision,published:{revision,settings:durationSettings(state.draft)},draft:null,history:[...state.history,{revision:state.published.revision,settings:{...state.published.settings}}]};
}
export function restoreDraft(state,revision,expected){
 assertRevision(state,expected);
 const previous=state.history.find(x=>x.revision===revision);
 if(!previous)throw Error("Unknown revision");
 return saveDraft(state,previous.settings,expected);
}
export function publishedSettings(state){return durationSettings(state.published.settings);}
