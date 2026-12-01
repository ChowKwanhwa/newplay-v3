export async function guestActions(trace:any){
 if(!trace||typeof trace!=='object'||Array.isArray(trace)||Object.keys(trace).sort().join(',')!=='codec,data'||trace.codec!=='gzip-json-v1'||typeof trace.data!=='string'||trace.data.length===0||trace.data.length>180000||trace.data.length%4===1||! /^[A-Za-z0-9_-]+$/.test(trace.data))throw Error('invalid_trace');
 const padded=trace.data.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(trace.data.length/4)*4,'=');const raw=atob(padded);if(btoa(raw).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')!==trace.data)throw Error('invalid_base64');
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 let length=0;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>3200000){await reader.cancel();throw Error('decoded_too_large');}chunks.push(value);}}catch(e){try{await reader.cancel();}catch{}throw e;}
 const decoded=new Uint8Array(length);let offset=0;for(const c of chunks){decoded.set(c,offset);offset+=c.length;}
 const actions=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded));
 if(!Array.isArray(actions)||actions.length>100000)throw Error('invalid_actions');return actions;
}
