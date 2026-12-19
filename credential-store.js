'use strict';
const fs=require('node:fs'),path=require('node:path'),{modelID}=require('./agent');
const validKey=k=>typeof k==='string'&&k.length>=10&&k.length<=256&&!/\s/.test(k);
class CredentialStore {
 constructor(dir,safe,platform=process.platform){this.file=path.join(dir,'floatail-gemini-v1.enc');this.safe=safe;this.platform=platform;this.warning='';}
 available(){try{return this.safe?.isEncryptionAvailable()===true&&(this.platform!=='linux'||(typeof this.safe.getSelectedStorageBackend==='function'&&['gnome_libsecret','kwallet','kwallet5','kwallet6'].includes(this.safe.getSelectedStorageBackend())));}catch{return false;}}
 exists(){return fs.existsSync(this.file);}
 load(){this.warning='';if(!this.exists())return null;if(!this.available()){this.warning='無法使用系統加密服務；已保存的金鑰未載入。';return null;}try{if(fs.statSync(this.file).size>8192)throw Error();const obj=JSON.parse(this.safe.decryptString(fs.readFileSync(this.file)));if(!validKey(obj.key)||!modelID(obj.model)||obj.version!==1)throw Error();return {key:obj.key,model:obj.model};}catch{this.warning='無法解密已保存的設定。請清除後重新設定。';return null;}}
 save(key,model){if(!validKey(key)||!modelID(model)||!this.available())throw Error('系統安全加密不可用，無法記住金鑰。請取消記住後重新測試。');const tmp=this.file+'.tmp';try{const encrypted=this.safe.encryptString(JSON.stringify({version:1,key,model}));if(!Buffer.isBuffer(encrypted)||!encrypted.length)throw Error();fs.writeFileSync(tmp,encrypted,{mode:0o600});fs.renameSync(tmp,this.file);this.warning='';}catch{try{fs.rmSync(tmp,{force:true});}catch{}throw Error('加密設定儲存失敗；未改用明文儲存。');}}
 clear(){try{fs.rmSync(this.file,{force:true});fs.rmSync(this.file+'.tmp',{force:true});this.warning='';}catch{throw Error('無法刪除已保存的加密設定，請檢查檔案權限。');}}
 status(){return {rememberAvailable:this.available(),remembered:this.exists(),storageWarning:this.warning};}
}
module.exports={CredentialStore,validKey};
