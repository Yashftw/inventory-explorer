import http from 'node:http';import fs from 'node:fs';
const dir=new URL('../public/',import.meta.url),port=process.env.PORT||3000;
const files={'/':['index.html','text/html'],'/inventory.json':['inventory.json','application/json']};
http.createServer((q,r)=>{const f=files[new URL(q.url,'http://x').pathname];if(!f){r.writeHead(404);return r.end('Not found')}r.writeHead(200,{'content-type':f[1]+'; charset=utf-8'});r.end(fs.readFileSync(new URL(f[0],dir)))}).listen(port,()=>console.log('Open http://localhost:'+port));
