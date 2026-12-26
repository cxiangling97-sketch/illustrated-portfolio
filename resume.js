import {loadContent,isLocalSite} from './content-store.js?v=cover-2';
const preview=new URLSearchParams(location.search).get('preview')==='1';
if (preview) document.querySelector('#resume-back').href='./index.html?preview=1';
const content=await loadContent(preview || isLocalSite).catch(()=>null);
const image=document.querySelector('#resume-image');
if (content?.resumeImage) {
  image.onload=()=>{image.hidden=false;document.querySelector('#resume-empty').hidden=true;};
  image.onerror=()=>{document.querySelector('#resume-empty').textContent='简历图片暂时无法加载。';};
  image.src=content.resumeImage;
}
