import {readFileSync,writeFileSync} from 'node:fs';
import {inflateSync,deflateSync} from 'node:zlib';
// Accepts the unfiltered RGBA PNG produced by extract-banner.mjs.
const [input,output]=process.argv.slice(2);
if (!input || !output) throw Error('Usage: node tools/clean-flower-matte.mjs input.png output.png');
const png=readFileSync(input);
let pos=8,w,h,parts=[];
while(pos<png.length) {
  const len=png.readUInt32BE(pos),type=png.toString('ascii',pos+4,pos+8);
  if(type==='IHDR') {
    w=png.readUInt32BE(pos+8); h=png.readUInt32BE(pos+12);
    if(png[pos+16]!==8 || png[pos+17]!==6 || png[pos+20]!==0) throw Error('Expected non-interlaced 8-bit RGBA');
  }
  if(type==='IDAT') parts.push(png.subarray(pos+8,pos+8+len));
  pos+=len+12;
}
const raw=inflateSync(Buffer.concat(parts)), pixels=new Uint8Array(w*h*4);
for(let y=0;y<h;y++) {
  const row=y*(w*4+1);
  if(raw[row]!==0) throw Error('Expected unfiltered PNG rows');
  pixels.set(raw.subarray(row+1,row+1+w*4),y*w*4);
}
const count=w*h, visited=new Uint8Array(count), queue=new Int32Array(count);
let head=0,tail=0;
function background(i) {
  const j=i*4, r=pixels[j],g=pixels[j+1],b=pixels[j+2],a=pixels[j+3];
  return a===0 || (Math.min(r,g,b)>205 && Math.max(r,g,b)-Math.min(r,g,b)<55);
}
function add(i) {if(!visited[i] && background(i)) {visited[i]=1;queue[tail++]=i;}}
for(let x=0;x<w;x++) {add(x);add((h-1)*w+x);}
for(let y=0;y<h;y++) {add(y*w);add(y*w+w-1);}
while(head<tail) {
  const i=queue[head++],x=i%w,y=Math.floor(i/w);
  if(x) add(i-1); if(x+1<w) add(i+1); if(y) add(i-w); if(y+1<h) add(i+w);
}
let removed=0, softened=0;
for(let i=0;i<count;i++) {
  const j=i*4;
  if(visited[i]) {if(pixels[j+3]) removed++;pixels.fill(0,j,j+4);continue;}
  // Recover the alpha of neutral, light edge pixels blended against the pale matte.
  const r=pixels[j],g=pixels[j+1],b=pixels[j+2],lo=Math.min(r,g,b),hi=Math.max(r,g,b);
  if(lo<45 || hi-lo>45) continue;
  const x=i%w,y=Math.floor(i/w);
  let adjacent=false;
  for(let dy=-2;dy<=2 && !adjacent;dy++) for(let dx=-2;dx<=2;dx++) {
    const xx=x+dx,yy=y+dy;
    if(xx>=0 && xx<w && yy>=0 && yy<h && visited[yy*w+xx]) {adjacent=true;break;}
  }
  if(!adjacent) continue;
  const opacity=Math.max(0,Math.min(1,1-lo/245));
  if(opacity<.12) continue;
  for(let c=0;c<3;c++) pixels[j+c]=Math.max(0,Math.min(255,Math.round((pixels[j+c]-[253,250,237][c]*(1-opacity))/opacity)));
  pixels[j+3]=Math.round(pixels[j+3]*opacity);softened++;
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++) n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,data) {
  const body=Buffer.concat([Buffer.from(type),data]);let crc=0xffffffff;
  for(const v of body) crc=crcTable[(crc^v)&255]^(crc>>>8);
  const len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([len,body,sum]);
}
const rows=Buffer.alloc((w*4+1)*h);
for(let y=0;y<h;y++) rows.set(pixels.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
const header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;
writeFileSync(output,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));
console.log({removed,softened});
