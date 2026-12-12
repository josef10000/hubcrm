import {createHmac,timingSafeEqual} from 'node:crypto';
export function sign(org,secret,ttl=60){
 if(!/^[A-Za-z0-9_.:@%-]{1,200}$/.test(org)||secret.length<32)throw new Error('invalid token settings');
 const payload=Buffer.from(JSON.stringify({org,exp:Math.floor(Date.now()/1000)+Math.min(ttl,300)})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
export function verify(value,secret){
 if(typeof value!=='string'||secret.length<32)throw new Error('invalid authorization');
 const [payload,signature,...rest]=value.split('.');
 const expected=createHmac('sha256',secret).update(payload||'').digest();
 const supplied=Buffer.from(signature||'','base64url');
 if(rest.length||supplied.length!==expected.length||!timingSafeEqual(expected,supplied))throw new Error('invalid authorization');
 const claims=JSON.parse(Buffer.from(payload,'base64url').toString());
 const now=Math.floor(Date.now()/1000);
 if(!Number.isInteger(claims.exp)||claims.exp<=now||claims.exp>now+300||!/^[A-Za-z0-9_.:@%-]{1,200}$/.test(claims.org))throw new Error('invalid authorization');
 return claims.org;
}
export function documentPath(path,org){
 if(typeof path!=='string'||path.length>1500||path.split('/').some(p=>!p||p==='.'||p==='..')||path.split('/').length%2||!path.startsWith('organizations/'+org+'/'))throw new Error('invalid path');
 const parts=path.split('/');return {path,parent:parts.slice(0,-1).join('/'),id:parts.at(-1)};
}
