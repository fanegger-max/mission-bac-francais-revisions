import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
// Build-time only: read from a locally checked-out trusted central repository.
export function gitBlobId(bytes){return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");}
export function createVerifiedReader(repoDir){
 return async function readVerified(path,blob,revision){
  if(!/^[a-f0-9]{40}$/.test(revision)||!/^[a-f0-9]{40}$/.test(blob)||typeof path!=="string"||! /^(modeles-pedagogiques|variantes\/moteur|validation)\/[a-zA-Z0-9_./-]+\.json$/.test(path)||path.split("/").some(p=>p===".."||p==="."||!p))throw Error("Invalid reference");
  const bytes=execFileSync("git",["-C",repoDir,"cat-file","blob",revision+":"+path],{maxBuffer:16*1024*1024});
  if(gitBlobId(bytes)!==blob)throw Error("Blob mismatch");
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 };
}
