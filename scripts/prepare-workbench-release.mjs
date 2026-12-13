import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {withStudioSession} from './qa-studio-session.mjs';
import {loadLocalAssetManifest,resolveLocalAssetPath} from '../workbench/local-asset-manifest.mjs';

// Explicit user authorization: publish the current finished Workbench and its
// ready processed assets. Originals, local locators and user drafts stay local.
const root=path.resolve(import.meta.dirname,'..');
const output=path.join(root,'workbench/assets/shared');
fs.mkdirSync(output,{recursive:true});
const keys=['material_id','spec_id','status','needs_mask','representation_class','rights_status','file','display_name_zh','display_name_en','material_name','category','form','source_position','identity_status','asset_key','width','height','subject_bounds','size_status','virtual_default_size_mm','label_kind','printed_label','quality_flags'];
const manifest=loadLocalAssetManifest({rootDir:root});
if(manifest.error)throw Error(manifest.error);
const assets=[];
for(const source of manifest.assets){
 if(source.status!=='ready'||source.needs_mask||source.rights_status==='prohibited')continue;
 const file=resolveLocalAssetPath({rootDir:root,file:source.file});
 if(!file)throw Error('Missing ready asset: '+source.file);
 const bytes=fs.readFileSync(file),sha=createHash('sha256').update(bytes).digest('hex');
 if(source.output_sha256&&source.output_sha256!==sha)throw Error('Asset SHA mismatch: '+source.file);
 fs.copyFileSync(file,path.join(output,source.file));
 assets.push({...Object.fromEntries(keys.filter(k=>source[k]!==undefined).map(k=>[k,source[k]])),publication_status:'user_authorized_release',sha256:sha});
}
if(!assets.length)throw Error('No ready source assets');
const clean=value=>Array.isArray(value)?value.map(clean):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([k])=>!['source_ref','sourceRef','source_locator','local_image_path','external_locator','source_url'].includes(k)).map(([k,v])=>[k,clean(v)])):typeof value==='string'?value.replace(/(?:[A-Z]:[\\/]|https?:\/\/)[^\s;]+/g,'[source omitted]'):value;
await withStudioSession({root,launchBrowser:false},async({base})=>{
 const read=async endpoint=>{const r=await fetch(base+endpoint);if(!r.ok)throw Error(endpoint+' '+r.status);return r.json();};
 const [data,launch,selection]=await Promise.all(['/api/data','/api/nature-launch','/api/selection'].map(read));
 if(!launch.available||!launch.validation?.ok)throw Error('Design package must validate before publication');
 fs.writeFileSync(path.join(root,'workbench/shared-release.json'),JSON.stringify(clean({version:'crystal-cloud-20261213',authorized_on:'2026-12-13',assets,data,launch,selection}),null,2)+'\n');
});
console.log(JSON.stringify({ready_assets:assets.length,files:new Set(assets.map(a=>a.file)).size,output},null,2));
