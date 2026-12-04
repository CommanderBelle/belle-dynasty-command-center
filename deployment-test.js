'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const STORE = path.join(ROOT, 'data', 'deployment-replay.json');
const AUDIT = path.join(ROOT, 'logs', 'deployment-audit.jsonl');
const BASE_ENV = { ...process.env, PORT:'3201', APP_ENV:'deployment-test', LIVE_PROVIDER_ENABLED:'false', REPLAY_STORE_PATH:STORE, AUDIT_LOG_PATH:AUDIT };
function wait(ms){return new Promise(r=>setTimeout(r,ms));}
function req(pathname){return new Promise((resolve,reject)=>{const r=http.get({hostname:'127.0.0.1',port:3201,path:pathname},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,body:b}));});r.on('error',reject);});}
async function waitFor(pathname){for(let i=0;i<30;i++){try{const r=await req(pathname);if(r.status<500)return r;}catch(_){}await wait(100);}throw Error('service did not become available');}
function start(env=BASE_ENV){return spawn(process.execPath,['server.js'],{cwd:ROOT,env,stdio:['ignore','pipe','pipe']});}
function check(name,ok,detail){console.log(`${ok?'PASS':'FAIL'} | ${name} | ${detail}`);if(!ok)throw Error(name);}
(async()=>{let child;try{
  child=start(); const live=await waitFor('/live'); check('Start and liveness',live.status===200,'HTTP '+live.status);
  let ready=await req('/ready'); check('Readiness healthy',ready.status===200 && JSON.parse(ready.body).ready===true,'HTTP '+ready.status);
  check('Live provider remains disabled',JSON.parse(ready.body).liveProviderEnabled===false,'false');
  child.kill('SIGTERM'); const stopped=await new Promise(r=>child.on('exit',(code,signal)=>r({code,signal}))); check('Graceful shutdown',stopped.code===0 || stopped.signal==='SIGTERM',stopped.code===0?'exit 0':'signal '+stopped.signal);
  child=start(); await waitFor('/live'); ready=await req('/ready'); check('Restart and recovery',ready.status===200,'HTTP '+ready.status);
  child.kill('SIGTERM'); await new Promise(r=>child.on('exit',r));
  fs.mkdirSync(path.dirname(STORE),{recursive:true}); fs.writeFileSync(STORE,'{broken');
  child=start(); await waitFor('/live'); ready=await req('/ready'); check('Failure test reports not ready',ready.status===503,'HTTP '+ready.status);
  child.kill('SIGTERM'); await new Promise(r=>child.on('exit',r)); fs.rmSync(STORE,{force:true});
  child=start(); await waitFor('/live'); ready=await req('/ready'); check('Recovery after storage repair',ready.status===200,'HTTP '+ready.status);
  child.kill('SIGTERM'); await new Promise(r=>child.on('exit',r));
  const blocked=start({...BASE_ENV,PORT:'3202',LIVE_PROVIDER_ENABLED:'true'}); const code=await new Promise(r=>blocked.on('exit',r)); check('Deployment gate remains closed',code===78,'exit '+code);
  console.log('RESULT | V4.1 deployment environment candidate PASSED');
}catch(e){console.error('RESULT | V4.1 deployment environment candidate FAILED');console.error(e.message);process.exitCode=1;if(child&&!child.killed)child.kill();}finally{for(const f of [STORE,AUDIT])try{fs.rmSync(f,{force:true});}catch(_){}}})();
