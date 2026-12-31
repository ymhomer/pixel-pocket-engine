/* Pixel Pocket Engine 0.2 — GBC-inspired indexed-pixel renderer.
 * No frameworks or external runtime dependencies. */
(function(root, factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PixelPocket=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='0.2.0', TILE=8, MAX_MAP=128, MAX_ART=64, MAX_LAYERS=16;
const copy=x=>JSON.parse(JSON.stringify(x));
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const safeID=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const color=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
function check(ok,msg){if(!ok)throw Error('PixelPocket: '+msg)}
function validate(project){
 check(isObj(project)&&project.schema===1,'project schema must be 1');
 const {palettes,art,animations,scenes}=project;
 check(isObj(palettes)&&Object.keys(palettes).length>=1&&Object.keys(palettes).length<=16,'1–16 palette banks required');
 for(const [id,p] of Object.entries(palettes)){
   check(safeID(id)&&Array.isArray(p)&&p.length===4&&p.every(color),'invalid four-color palette '+id);
 }
 check(isObj(art)&&Object.keys(art).length>0&&Object.keys(art).length<=512,'1–512 art assets required');
 for(const [id,a] of Object.entries(art)){
   check(safeID(id)&&isObj(a)&&['tile','sprite'].includes(a.kind)&&own(palettes,a.palette),'invalid art '+id);
   check(Array.isArray(a.rows)&&integer(a.rows.length,8,MAX_ART)&&a.rows.length%8===0,'invalid height '+id);
   const w=typeof a.rows[0]==='string'?a.rows[0].length:0;
   check(integer(w,8,MAX_ART)&&w%8===0&&(a.kind!=='tile'||(w===8&&a.rows.length===8)),'invalid width '+id);
   const regex=a.kind==='tile'?/^[0123]+$/:/^[.123]+$/;
   check(a.rows.every(r=>typeof r==='string'&&r.length===w&&regex.test(r)),'invalid indexed pixels '+id);
   check(a.solid===undefined||typeof a.solid==='boolean','invalid solid '+id);
 }
 check(isObj(animations)&&Object.keys(animations).length<=128,'invalid animations');
 for(const [id,a] of Object.entries(animations)){
   check(safeID(id)&&isObj(a)&&finite(a.fps,.1,30)&&Array.isArray(a.frames)&&integer(a.frames.length,1,64)&&a.frames.every(f=>own(art,f)&&art[f].kind==='sprite'),'invalid animation '+id);
   const base=art[a.frames[0]];
   check(a.frames.every(f=>art[f].rows.length===base.rows.length&&art[f].rows[0].length===base.rows[0].length),'animation frames must have equal dimensions '+id);
 }
 check(isObj(scenes)&&integer(Object.keys(scenes).length,1,20),'1–20 scenes required');
 for(const [id,s] of Object.entries(scenes)){
   check(safeID(id)&&isObj(s)&&integer(s.width,1,MAX_MAP)&&integer(s.height,1,MAX_MAP),'invalid map '+id);
   check(Array.isArray(s.layers)&&integer(s.layers.length,1,MAX_LAYERS),'invalid layers '+id);
   const ids=new Set(),entityIds=new Set();
   for(const layer of s.layers){
     check(isObj(layer)&&safeID(layer.id)&&!ids.has(layer.id)&&['tiles','entities'].includes(layer.type),'invalid/duplicate layer ID');ids.add(layer.id);
     check(layer.visible===undefined||typeof layer.visible==='boolean','invalid visible');
     check(layer.space===undefined||['world','screen'].includes(layer.space),'invalid layer space');
     if(layer.type==='tiles'){
       check(Array.isArray(layer.cells)&&layer.cells.length===s.width*s.height&&layer.cells.every(t=>t===null||own(art,t)&&art[t].kind==='tile'),'invalid tile map '+layer.id);
     }else{
       check(Array.isArray(layer.entities)&&layer.entities.length<=512,'invalid entity list');
       for(const e of layer.entities){
         check(isObj(e)&&safeID(e.id)&&!entityIds.has(e.id)&&integer(e.x,-512,MAX_MAP*TILE)&&integer(e.y,-512,MAX_MAP*TILE),'invalid entity');entityIds.add(e.id);
         check((own(art,e.art)&&art[e.art].kind==='sprite')!==own(animations,e.animation),'entity needs exactly one sprite or animation '+e.id);
         check(e.flip===undefined||typeof e.flip==='boolean','invalid flip');
         check(e.collider===undefined||(isObj(e.collider)&&integer(e.collider.x,0,MAX_ART)&&integer(e.collider.y,0,MAX_ART)&&integer(e.collider.w,1,MAX_ART)&&integer(e.collider.h,1,MAX_ART)),'invalid collider '+e.id);
       }
     }
   }
 }
 return true;
}
class Engine{
 constructor(canvas,project,{width=160,height=144,canvasFactory=null}={}){
   check(canvas&&typeof canvas.getContext==='function','display canvas required');
   check(integer(width,8,640)&&integer(height,8,576),'invalid viewport');
   this.canvas=canvas;this.width=width;this.height=height;canvas.width=width;canvas.height=height;
   this.ctx=canvas.getContext('2d',{alpha:false});check(this.ctx,'Canvas 2D unavailable');this.ctx.imageSmoothingEnabled=false;
   this.factory=canvasFactory||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c});
   this.cache=new Map();this.buffers=new Map();this.camera={x:0,y:0};this.clock=0;this.frameRequest=null;
   this.loadProject(project);
 }
 makeCanvas(w,h){const c=this.factory(w,h);c.width=w;c.height=h;return c}
 loadProject(project,sceneId=Object.keys(project?.scenes||{})[0]){
   validate(project);check(own(project.scenes,sceneId),'unknown scene '+sceneId);
   this.project=copy(project);this.cache.clear();this.selectScene(sceneId);return this;
 }
 selectScene(id){
   check(own(this.project.scenes,id),'unknown scene '+id);this.sceneId=id;this.scene=this.project.scenes[id];this.camera={x:0,y:0};this.buffers.clear();this.clock=0;
   for(const l of this.scene.layers){
     const canvas=this.makeCanvas(this.width,this.height),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
     this.buffers.set(l.id,{canvas,ctx});
   }return this;
 }
 asset(id){
   check(own(this.project.art,id),'unknown art '+id);
   if(this.cache.has(id))return this.cache.get(id);
   const a=this.project.art[id],p=this.project.palettes[a.palette],c=this.makeCanvas(a.rows[0].length,a.rows.length),ctx=c.getContext('2d');
   ctx.imageSmoothingEnabled=false;
   for(let y=0;y<a.rows.length;y++)for(let x=0;x<a.rows[y].length;x++){
     const v=a.rows[y][x];if(v==='.')continue;ctx.fillStyle=p[Number(v)];ctx.fillRect(x,y,1,1);
   }
   this.cache.set(id,c);return c;
 }
 frame(entity,time){
   if(entity.art)return entity.art;
   const a=this.project.animations[entity.animation];
   return a.frames[Math.floor(Math.max(0,time)*a.fps/1000)%a.frames.length];
 }
 layer(id){const layer=this.scene.layers.find(l=>l.id===id);check(layer,'unknown layer '+id);return layer}
 entity(id){for(const l of this.scene.layers)if(l.type==='entities'){const e=l.entities.find(e=>e.id===id);if(e)return e}check(false,'unknown entity '+id)}
 setVisible(id,visible){this.layer(id).visible=Boolean(visible)}
 setTile(id,x,y,artId){
   const l=this.layer(id);check(l.type==='tiles'&&integer(x,0,this.scene.width-1)&&integer(y,0,this.scene.height-1),'invalid cell');
   check(artId===null||own(this.project.art,artId)&&this.project.art[artId].kind==='tile','cell requires tile asset');
   l.cells[y*this.scene.width+x]=artId;return this;
 }
 setPixel(id,x,y,value){
   const a=this.project.art[id];check(a&&integer(x,0,a.rows[0].length-1)&&integer(y,0,a.rows.length-1),'invalid pixel');
   check(typeof value==='string'&&(a.kind==='tile'?/^[0123]$/:/^[.123]$/).test(value),'invalid palette index');
   a.rows[y]=a.rows[y].slice(0,x)+value+a.rows[y].slice(x+1);this.cache.delete(id);return this;
 }
 setPalette(id,colors){check(own(this.project.palettes,id)&&Array.isArray(colors)&&colors.length===4&&colors.every(color),'invalid palette');
   this.project.palettes[id]=[...colors];this.cache.clear();return this;
 }
 setArtPalette(id,palette){check(own(this.project.art,id)&&own(this.project.palettes,palette),'invalid asset/palette');this.project.art[id].palette=palette;this.cache.delete(id);return this}
 setCamera(x,y){check(Number.isFinite(x)&&Number.isFinite(y),'invalid camera');this.camera.x=Math.max(0,Math.min(Math.floor(x),this.scene.width*TILE-this.width));this.camera.y=Math.max(0,Math.min(Math.floor(y),this.scene.height*TILE-this.height));return this}
 rect(e,x=e.x,y=e.y){const c=e.collider||{x:0,y:0,w:this.asset(this.frame(e,this.clock)).width,h:this.asset(this.frame(e,this.clock)).height};return {x:x+c.x,y:y+c.y,w:c.w,h:c.h}}
 overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
 blocked(entity,x,y){
   const r=this.rect(entity,x,y),s=this.scene;
   if(r.x<0||r.y<0||r.x+r.w>s.width*TILE||r.y+r.h>s.height*TILE)return true;
   for(const l of s.layers){if(l.space==='screen')continue;
     if(l.type==='tiles'){
       for(let ty=Math.floor(r.y/TILE);ty<=Math.floor((r.y+r.h-1)/TILE);ty++)
       for(let tx=Math.floor(r.x/TILE);tx<=Math.floor((r.x+r.w-1)/TILE);tx++){
         const tile=l.cells[ty*s.width+tx];if(tile&&this.project.art[tile].solid)return true;
       }
     }else for(const e of l.entities)if(e.id!==entity.id&&e.collider&&this.overlaps(r,this.rect(e)))return true;
   }return false;
 }
 move(id,dx,dy){
   check(integer(dx,-256,256)&&integer(dy,-256,256),'move uses integer pixel delta');const e=this.entity(id);let moved=false;
   // Axis-separate, pixel-by-pixel motion avoids crossing solid tiles at high speed.
   for(let i=0;i<Math.abs(dx);i++){const x=e.x+Math.sign(dx);if(this.blocked(e,x,e.y))break;e.x=x;moved=true}
   for(let i=0;i<Math.abs(dy);i++){const y=e.y+Math.sign(dy);if(this.blocked(e,e.x,y))break;e.y=y;moved=true}
   if(dx)e.flip=dx<0;return moved;
 }
 drawAsset(ctx,id,x,y,flip=false){
   const asset=this.asset(id);x=Math.floor(x);y=Math.floor(y);
   if(flip){ctx.save();ctx.translate(x+asset.width,y);ctx.scale(-1,1);ctx.drawImage(asset,0,0);ctx.restore()}else ctx.drawImage(asset,x,y);
 }
 render(time=this.clock){
   check(Number.isFinite(time)&&time>=0,'invalid time');this.clock=time;
   const s=this.scene,v=this.camera;
   this.ctx.fillStyle='#172132';this.ctx.fillRect(0,0,this.width,this.height);
   for(const l of s.layers){
     const {canvas,ctx}=this.buffers.get(l.id);ctx.clearRect(0,0,this.width,this.height);
     const ox=l.space==='screen'?0:v.x,oy=l.space==='screen'?0:v.y;
     if(l.type==='tiles'){
       const x0=Math.max(0,Math.floor(ox/TILE)),y0=Math.max(0,Math.floor(oy/TILE));
       const x1=Math.min(s.width,Math.ceil((ox+this.width)/TILE)),y1=Math.min(s.height,Math.ceil((oy+this.height)/TILE));
       for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
         const a=l.cells[y*s.width+x];if(a!==null)this.drawAsset(ctx,a,x*TILE-ox,y*TILE-oy);
       }
     }else{
       let entities=l.entities;if(l.ySort)entities=[...entities].sort((a,b)=>(a.y+this.asset(this.frame(a,time)).height)-(b.y+this.asset(this.frame(b,time)).height));
       for(const e of entities)this.drawAsset(ctx,this.frame(e,time),e.x-ox,e.y-oy,e.flip);
     }
     if(l.visible!==false)this.ctx.drawImage(canvas,0,0);
   }return this.canvas;
 }
 layerCanvas(id){this.layer(id);return this.buffers.get(id).canvas}
 fit(container,max=6){const n=Math.max(1,Math.min(max,Math.floor(container.clientWidth/this.width)));this.canvas.style.width=this.width*n+'px';this.canvas.style.height=this.height*n+'px';this.canvas.style.imageRendering='pixelated';return n}
 start(update=()=>{}){
   if(this.frameRequest!==null)return;let last=null;const step=now=>{const dt=last===null?0:Math.min(50,Math.max(0,now-last));last=now;update(dt,this);this.render(this.clock+dt);if(this.frameRequest!==null)this.frameRequest=requestAnimationFrame(step);};
   this.frameRequest=requestAnimationFrame(step);
 }
 stop(){if(this.frameRequest!==null)cancelAnimationFrame(this.frameRequest);this.frameRequest=null}
 exportProject(){return JSON.stringify(this.project,null,2)}
 exportPNG(){return this.canvas.toDataURL('image/png')}
}
return {VERSION,TILE,validate,Engine};
});
