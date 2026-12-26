import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {deflateSync,inflateSync} from 'node:zlib';
const [input,output='assets']=process.argv.slice(2);
if (!input) throw Error('Usage: node tools/extract-banner.mjs banner.psd [output-directory]');
const b=readFileSync(input); let p=0;
const u16=()=>{const v=b.readUInt16BE(p);p+=2;return v};
const i16=()=>{const v=b.readInt16BE(p);p+=2;return v};
const u32=()=>{const v=b.readUInt32BE(p);p+=4;return v};
const i32=()=>{const v=b.readInt32BE(p);p+=4;return v};
const str=n=>{const v=b.toString('ascii',p,p+n);p+=n;return v};
if(str(4)!=='8BPS'||u16()!==1) throw Error('Only PSD version 1 is supported');
p+=6;const channels=u16(),height=u32(),width=u32(),depth=u16(),mode=u16();
if(depth!==8||mode!==3) throw Error('Expected 8-bit RGB PSD');
p+=4+b.readUInt32BE(p);p+=4+b.readUInt32BE(p);
const maskLength=u32(), layerLength=u32(), count=Math.abs(i16()), layers=[];
for(let i=0;i<count;i++){
 const top=i32(),left=i32(),bottom=i32(),right=i32(),n=u16(),cs=[];
 for(let j=0;j<n;j++)cs.push({id:i16(),len:u32()});
 p+=8;const opacity=b[p++];p+=3;
 const extra=u32(),end=p+extra;const mask=u32();p+=mask;const ranges=u32();p+=ranges;
 const start=p,l=b[p++];let name=b.toString('latin1',p,p+l);p=start+Math.ceil((1+l)/4)*4;
 while(p+12<=end){p+=4;const key=str(4),size=u32(),at=p;
  if(key==='luni'&&size>=4){const chars=b.readUInt32BE(at);name=Buffer.from(b.subarray(at+4,at+4+chars*2)).swap16().toString('utf16le');}
  p=at+size+(size%2);
 }
 p=end;layers.push({name,left,top,right,bottom,opacity,cs});
}
function unpack(data,w,h){
 const type=data.readUInt16BE(0),size=w*h;
 if(type===0)return data.subarray(2,2+size);
 if(type===2||type===3){
  const out=inflateSync(data.subarray(2));
  if(type===3)for(let y=0;y<h;y++)for(let x=1;x<w;x++)out[y*w+x]=(out[y*w+x]+out[y*w+x-1])&255;
  return out;
 }
 if(type!==1)throw Error('Unknown compression '+type);
 const out=Buffer.alloc(size);let s=2+2*h,d=0;
 for(let y=0;y<h;y++){
  const end=s+data.readUInt16BE(2+y*2),rowEnd=(y+1)*w;
  while(s<end&&d<rowEnd){
   const n=data.readInt8(s++);
   if(n>=0){const len=n+1;data.copy(out,d,s,s+len);s+=len;d+=len;}
   else if(n!==-128){const len=1-n;out.fill(data[s++],d,d+len);d+=len;}
  }
  s=end;d=rowEnd;
 }
 return out;
}
for(const layer of layers){
 const w=layer.right-layer.left,h=layer.bottom-layer.top;layer.planes={};
 for(const c of layer.cs){
  if(w>0&&h>0&&[-1,0,1,2].includes(c.id))layer.planes[c.id]=unpack(b.subarray(p,p+c.len),w,h);
  p+=c.len;
 }
 console.log(layer.name, [layer.left,layer.top,layer.right,layer.bottom],Object.keys(layer.planes));
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function chunk(type,data){
 const tag=Buffer.from(type),body=Buffer.concat([tag,data]);let crc=0xffffffff;
 for(const v of body)crc=crcTable[(crc^v)&255]^(crc>>>8);
 const len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([len,body,sum]);
}
function exportLayer(index,name,crop){
 const l=layers[index],w=l.right-l.left,h=l.bottom-l.top,[cx,cy,cw,ch]=crop;
 const raw=Buffer.alloc((cw*4+1)*ch);let opaque=0,partial=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=l.left+x-cx,dy=l.top+y-cy;if(dx<0||dy<0||dx>=cw||dy>=ch)continue;
  const i=y*w+x,o=dy*(cw*4+1)+1+dx*4;
  const a=Math.round((l.planes[-1]?.[i]??255)*l.opacity/255);raw[o+3]=a;
  if(a) {
   raw[o]=l.planes[0]?.[i]??0;raw[o+1]=l.planes[1]?.[i]??0;raw[o+2]=l.planes[2]?.[i]??0;
  }
  if(a===255)opaque++;else if(a>0)partial++;
 }
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(cw);ihdr.writeUInt32BE(ch,4);ihdr[8]=8;ihdr[9]=6;
 const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
 mkdirSync(output,{recursive:true});writeFileSync(output+'/'+name,png);
 console.log(name,{opaque,partial,bytes:png.length});
}
exportLayer(1,'hero-lettering.png',[0,75,1120,915]);
exportLayer(14,'hero-flower.png',[1140,250,745,734]);
