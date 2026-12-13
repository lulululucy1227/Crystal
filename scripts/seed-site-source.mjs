import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
// Sites imposes a per-push (not repository-size) limit. Seed exact immutable
// Git objects through small cumulative commits, then use the normal publisher.
// No working-tree edits, history rewriting, image conversion or token files.
process.stderr.write('Ready for Site credential JSON on hidden stdin.\n');
if(process.stdin.isTTY)process.stdin.setRawMode(true);
const credential=await new Promise((resolve,reject)=>{let text='';process.stdin.setEncoding('utf8');const read=chunk=>{text+=chunk;if(/[\r\n]/.test(text)){process.stdin.off('data',read);if(process.stdin.isTTY)process.stdin.setRawMode(false);process.stdin.pause();try{resolve(JSON.parse(text.trim()));}catch(e){reject(e);}}};process.stdin.on('data',read);process.stdin.resume();});
const git='C:/Program Files/Git/cmd/git.exe';
const index=path.join(process.cwd(),'.git','site-seed-index');
const run=(args,{input,seed=false,remote=false}={})=>{
 const env={...process.env,...(seed?{GIT_INDEX_FILE:index}:{}),...(remote?{SITE_AUTH:`Authorization: Bearer ${credential.token}`}:{})};
 const auth=remote?['-c','credential.helper=','-c','http.extraHeader=',`--config-env=http.${credential.remote_url}.extraHeader=SITE_AUTH`]:[];
 const r=spawnSync(git,[...auth,...args],{env,input,encoding:'utf8',maxBuffer:5*1024*1024});
 if(r.status!==0)throw Error((r.stderr||r.error?.message||'Git failed').replaceAll(credential.token,'[redacted]'));
 return r.stdout.trim();
};
try{
 const [authorName,authorEmail]=run(['show','-s','--format=%an%n%ae','HEAD']).split('\n');
 const originalHead=run(['rev-parse','HEAD']);
 if(run(['ls-remote','--heads',credential.remote_url,`refs/heads/${credential.branch}`],{remote:true}))throw Error('Seed requires a new, empty remote branch; preserve any existing history.');
 const files=run(['ls-tree','-rl','HEAD']).split('\n').map(line=>{const [meta,name]=line.split('\t');const [mode,,sha,size]=meta.trim().split(/\s+/);return {mode,sha,size:Number(size),name};});
 const groups=[];let group=[],bytes=0;
 for(const f of files){if(bytes+f.size>40*1024*1024&&group.length){groups.push(group);group=[];bytes=0;}group.push(f);bytes+=f.size;}if(group.length)groups.push(group);
 let parent;
 run(['read-tree','--empty'],{seed:true});
 for(let i=0;i<groups.length;i++){
  run(['update-index','--index-info'],{seed:true,input:groups[i].map(f=>`${f.mode} ${f.sha}\t${f.name}`).join('\n')+'\n'});
  const tree=run(['write-tree'],{seed:true});const commit=run(['-c',`user.name=${authorName}`,'-c',`user.email=${authorEmail}`,'commit-tree',tree,...(parent?['-p',parent]:[])],{input:`Crystal immutable release objects ${i+1}\n`});
  run(['push',credential.remote_url,`${commit}:refs/heads/${credential.branch}`],{remote:true});
  parent=commit;
  console.log(JSON.stringify({group:i+1,files:groups[i].length,bytes:groups[i].reduce((n,f)=>n+f.size,0)}));
 }
 const originalTree=run(['rev-parse',originalHead+'^{tree}']);
 if(run(['rev-parse',parent+'^{tree}'])!==originalTree)throw Error('Seed tree differs from the verified release');
 const merged=run(['-c',`user.name=${authorName}`,'-c',`user.email=${authorEmail}`,'commit-tree',originalTree,'-p',originalHead,'-p',parent],{input:'Reconcile exact verified release with incremental upload history\n'});
 run(['update-ref',`refs/heads/${credential.branch}`,merged,originalHead]);
 console.log(JSON.stringify({final_tree_unchanged:true,head:merged}));
}finally{if(fs.existsSync(index))fs.unlinkSync(index);}
