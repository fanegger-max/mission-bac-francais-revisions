import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createVerifiedReader,gitBlobId} from "./verified-reader.mjs";
import {buildTrainingSnapshot} from "./build-training-snapshot.mjs";
const dir=mkdtempSync(join(tmpdir(),"mbf-release-"));
try{
 const git=(...args)=>execFileSync("git",["-C",dir,...args],{encoding:"utf8"}).trim();
 git("init","-q");git("config","user.email","test@example.invalid");git("config","user.name","Test");
 const mp="modeles-pedagogiques/test.json",vp="variantes/moteur/test.json";
 const model={id:"m",version:1,series:[{id:"bleue",questions:[{id:"q"}]}]};
 const variant={id:"v",modele_id:"m",modele_version:1,support:"moteur_autonome",serie_id:"bleue"};
 for(const [p,d] of [[mp,model],[vp,variant]]){mkdirSync(join(dir,p,".."),{recursive:true});writeFileSync(join(dir,p),JSON.stringify(d));}
 git("add",".");git("commit","-qm","fixture");const revision=git("rev-parse","HEAD"),mb=git("rev-parse","HEAD:"+mp),vb=git("rev-parse","HEAD:"+vp);
 const readVerified=createVerifiedReader(dir);
 assert.equal(gitBlobId(Buffer.from(JSON.stringify(model))),mb);
 assert.deepEqual(await readVerified(mp,mb,revision),model);
 await assert.rejects(readVerified(mp,vb,revision),/Blob mismatch/);
 await assert.rejects(readVerified("../test.json",mb,revision),/Invalid reference/);
 await assert.rejects(readVerified(mp,mb,"main"),/Invalid reference/);
 writeFileSync(join(dir,mp),"{}");assert.deepEqual(await readVerified(mp,mb,revision),model);
 const entries=[{modelId:"m",moduleId:"n",stageId:"exercices",modelPath:mp,modelBlob:mb,variants:[{variantId:"v",path:vp,blob:vb}]}];
 const approval={modelId:"m",version:1,variantId:"v",sourcePath:vp,sourceBlob:vb,publication:true,pedagogical:true,referencesVerified:true,seriesId:"bleue"};
 const build=approvedRecords=>buildTrainingSnapshot({revision,entries,readVerified,approvedRecords});
 assert.equal((await build([])).snapshot.variants.length,0);
 assert.equal((await build([approval])).snapshot.variants.length,1);
 assert.equal((await build([{...approval,simulated:true}])).snapshot.variants.length,0);
 console.log("9 assertions passed");
}finally{rmSync(dir,{recursive:true,force:true});}
