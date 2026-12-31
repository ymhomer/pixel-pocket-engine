"use strict";
const $=id=>document.getElementById(id);
const initial=structuredClone(PocketProject);
const engine=new PixelPocket.Engine($('display'),initial);
let mode='play',selectedArt='grass',paintTile='grass',brush='1',erase=false,paused=false,grid=false,solo=null,savedVisibility=null;
let currentLayer='paths';
const thumbs=new Map();
function status(t){$('status').textContent=t}
function makeButton(label,fn,pressed){const b=document.createElement('button');b.textContent=label;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',fn);return b}
function updateSummary(){$('summary').textContent=Object.keys(engine.project.art).length+' ASSETS / '+Object.keys(engine.project.palettes).length+' BANKS / '+Object.keys(engine.project.scenes).length+' SCENES'}
function refreshSceneList(){
 $('scene').replaceChildren();
 for(const id of Object.keys(engine.project.scenes)){const o=new Option(id.toUpperCase(),id);$('scene').add(o)}
 $('scene').value=engine.sceneId;
}
function refreshLayerList(){
 $('layers').replaceChildren();thumbs.clear();$('paintLayer').replaceChildren();
 for(const l of engine.scene.layers){
   const row=document.createElement('div');row.className='layer';const c=document.createElement('canvas');c.width=160;c.height=144;c.setAttribute('aria-label',l.id+' preview');
   const flex=document.createElement('div'),title=document.createElement('strong'),info=document.createElement('small'),controls=document.createElement('div');title.textContent=l.id.toUpperCase().replaceAll('_',' ');info.textContent=l.type==='tiles'?'Tile map · '+engine.scene.width+'×'+engine.scene.height:'Sprite layer · '+l.entities.length+' objects';controls.className='layer-controls';
   const toggle=makeButton(l.visible===false?'HIDDEN':'VISIBLE',()=>{solo=null;savedVisibility=null;engine.setVisible(l.id,l.visible===false);refreshLayerList();status('Layer '+l.id+' '+(l.visible===false?'hidden':'visible'))},l.visible!==false);
   const btn=makeButton('SOLO',()=>{if(solo===l.id){for(const [id,v] of savedVisibility)engine.setVisible(id,v);solo=null;savedVisibility=null}else{if(solo===null)savedVisibility=engine.scene.layers.map(x=>[x.id,x.visible!==false]);solo=l.id;for(const x of engine.scene.layers)engine.setVisible(x.id,x.id===l.id)}refreshLayerList();status(solo?'Solo: '+solo:'Layers restored')},solo===l.id);
   controls.append(toggle,btn);flex.append(title,info,controls);row.append(c,flex);$('layers').append(row);thumbs.set(l.id,c);
   if(l.type==='tiles')$('paintLayer').add(new Option(l.id.toUpperCase(),l.id));
 }
 if([...$('paintLayer').options].some(o=>o.value===currentLayer))$('paintLayer').value=currentLayer;else currentLayer=$('paintLayer').value;
 drawThumbnails();
}
function drawThumbnails(){for(const [id,c] of thumbs){const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(engine.layerCanvas(id),0,0)}}
function setMode(v){mode=v;$('play').setAttribute('aria-pressed',String(v==='play'));$('paint').setAttribute('aria-pressed',String(v==='paint'));status(v==='play'?'Play mode: arrow keys / D-pad':'Paint mode: choose an atlas tile, layer and tap the map');}
function fit(){const n=engine.fit($('fit'),4);$('scale').textContent=n+'× · integer scale';const overlay=$('gridOverlay');overlay.style.width=engine.width*n+'px';overlay.style.height=engine.height*n+'px';overlay.style.backgroundSize=8*n+'px '+8*n+'px';overlay.style.backgroundPosition=(-engine.camera.x%8)*n+'px '+(-engine.camera.y%8)*n+'px'}
function applyScene(id){engine.selectScene(id);solo=null;savedVisibility=null;currentLayer='paths';refreshSceneList();engine.render();refreshLayerList();fit();status('Loaded scene '+id.toUpperCase())}
function refreshAtlas(){
 $('atlas').replaceChildren();const kind=$('kind').value,query=$('search').value.trim().toLowerCase();
 for(const [id,a] of Object.entries(engine.project.art)){
   if(kind!=='all'&&kind!==a.kind||query&&!id.includes(query))continue;
   const button=makeButton('',()=>selectAsset(id),id===selectedArt);button.dataset.asset=id;
   const box=document.createElement('span');box.className='asset-preview';const c=document.createElement('canvas'),src=engine.asset(id);c.width=src.width;c.height=src.height;const scale=Math.max(1,Math.floor(48/Math.max(c.width,c.height)));c.style.width=c.width*scale+'px';c.style.height=c.height*scale+'px';c.getContext('2d').drawImage(src,0,0);
   box.append(c);const name=document.createElement('span');name.textContent=id;button.append(box,name);$('atlas').append(button);
 }
}
function selectAsset(id){
 selectedArt=id;const a=engine.project.art[id];
 if(a.kind==='tile'){paintTile=id;$('selectedTile').textContent='TILE: '+id.toUpperCase()}
 brush=a.kind==='sprite'&&brush==='0'?'1':a.kind==='tile'&&brush==='.'?'1':brush;
 refreshAtlas();refreshEditor();status('Selected '+id+' ('+a.kind+')');
}
function refreshEditor(){
 const a=engine.project.art[selectedArt],w=a.rows[0].length,h=a.rows.length;
 $('assetID').textContent=selectedArt.toUpperCase();$('dimension').textContent=w+'×'+h+' · '+a.kind.toUpperCase();
 $('palette').replaceChildren();for(const id of Object.keys(engine.project.palettes))$('palette').add(new Option(id.toUpperCase(),id));$('palette').value=a.palette;
 const scale=Math.max(2,Math.floor(240/Math.max(w,h)));const c=$('editor');c.width=w*scale;c.height=h*scale;
 const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(engine.asset(selectedArt),0,0,c.width,c.height);ctx.fillStyle='#0b142850';for(let x=0;x<c.width;x+=scale)ctx.fillRect(x,0,1,c.height);for(let y=0;y<c.height;y+=scale)ctx.fillRect(0,y,c.width,1);
 $('colors').replaceChildren();const p=engine.project.palettes[a.palette];
 for(const value of (a.kind==='sprite'?['.','1','2','3']:['0','1','2','3'])){
   const b=makeButton(value==='.'?'T':value,()=>{brush=value;refreshEditor()},brush===value);b.className='colorBtn';b.style.background=value==='.'?'#304052':p[Number(value)];b.setAttribute('aria-label',value==='.'?'Transparent':('Color '+value));$('colors').append(b)
 }
 $('colorEditor').replaceChildren();const label=document.createElement('span');label.className='label';label.textContent='BANK';$('colorEditor').append(label);
 p.forEach((color,i)=>{const inp=document.createElement('input');inp.type='color';inp.value=color;inp.setAttribute('aria-label','Edit palette color '+i);inp.addEventListener('change',()=>{const colors=[...engine.project.palettes[a.palette]];colors[i]=inp.value;engine.setPalette(a.palette,colors);engine.render();refreshEditor();refreshAtlas();drawThumbnails()});$('colorEditor').append(inp)});
}
function move(dx,dy){
 try{const moved=engine.move('player',dx,dy),e=engine.entity('player');engine.setCamera(e.x-80,e.y-72);fit();engine.render();status(moved?'Player '+e.x+', '+e.y+' · Camera '+engine.camera.x+', '+engine.camera.y:'Blocked by collision');drawThumbnails()}catch(e){status(e.message)}
}
function doInteract(){
 try{const p=engine.entity('player'),e=engine.entity('treasure');if(Math.abs(p.x-e.x)+Math.abs(p.y-e.y)<30&&engine.project.art.chest_open){e.art='chest_open';engine.render();status('Treasure opened!')}else status('Move close to treasure before interacting.')}catch(e){status('No treasure in this scene.')}
}
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
$('scene').addEventListener('change',()=>applyScene($('scene').value));$('pause').addEventListener('click',()=>{paused=!paused;if(paused)engine.stop();else engine.start();$('pause').textContent=paused?'RESUME':'PAUSE';$('pause').setAttribute('aria-pressed',String(paused))});
$('play').addEventListener('click',()=>setMode('play'));$('paint').addEventListener('click',()=>setMode('paint'));$('erase').addEventListener('click',()=>{erase=!erase;$('erase').setAttribute('aria-pressed',String(erase));if(erase)setMode('paint')});
$('grid').addEventListener('click',()=>{grid=!grid;$('grid').setAttribute('aria-pressed',String(grid));$('gridOverlay').style.display=grid?'block':'none';fit()});
$('showAll').addEventListener('click',()=>{solo=null;savedVisibility=null;engine.scene.layers.forEach(l=>engine.setVisible(l.id,true));engine.render();refreshLayerList();status('All layers visible')});
$('reset').addEventListener('click',()=>{engine.loadProject(initial);selectedArt='grass';paintTile='grass';brush='1';erase=false;$('erase').setAttribute('aria-pressed','false');applyScene(engine.sceneId);refreshAtlas();refreshEditor();updateSummary();setMode('play')});
$('action').addEventListener('click',doInteract);document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>move(...b.dataset.dir.split(',').map(Number))));
$('paintLayer').addEventListener('change',()=>{currentLayer=$('paintLayer').value});
$('display').addEventListener('keydown',e=>{const dir={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};if(dir[e.key]){e.preventDefault();move(...dir[e.key])}else if(e.key.toLowerCase()==='a'){e.preventDefault();doInteract()}});
$('display').addEventListener('pointerdown',e=>{if(mode!=='paint')return;const b=e.currentTarget.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*engine.width/b.width+engine.camera.x)/8,y=Math.floor((e.clientY-b.top)*engine.height/b.height+engine.camera.y)/8;try{engine.setTile(currentLayer,Math.floor(x),Math.floor(y),erase?null:paintTile);engine.render();drawThumbnails();status((erase?'Erased':'Painted '+paintTile)+' at '+Math.floor(x)+','+Math.floor(y))}catch(e){status(e.message)}});
$('editor').addEventListener('pointerdown',e=>{const c=e.currentTarget,b=c.getBoundingClientRect(),a=engine.project.art[selectedArt],x=Math.floor((e.clientX-b.left)*a.rows[0].length/b.width),y=Math.floor((e.clientY-b.top)*a.rows.length/b.height);try{engine.setPixel(selectedArt,x,y,brush);engine.render();refreshEditor();refreshAtlas();drawThumbnails();status('Pixel updated: '+selectedArt+' '+x+','+y)}catch(e){status(e.message)}});
$('palette').addEventListener('change',()=>{engine.setArtPalette(selectedArt,$('palette').value);engine.render();refreshEditor();refreshAtlas();drawThumbnails()});
$('kind').addEventListener('change',refreshAtlas);$('search').addEventListener('input',refreshAtlas);
$('png').addEventListener('click',()=>{engine.canvas.toBlob(blob=>{if(blob)download(engine.sceneId+'-160x144.png',blob,'image/png')},'image/png');status('Exporting native-size screenshot.')});
$('exportProject').addEventListener('click',()=>{download('pixel-pocket-project.json',new Blob([engine.exportProject()],{type:'application/json'}));status('Project exported as editable JSON')});
$('importProject').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{const file=$('file').files[0];if(!file)return;try{if(file.size>4*1024*1024)throw Error('Maximum project size: 4 MiB');const data=JSON.parse(await file.text());PixelPocket.validate(data);engine.loadProject(data);selectedArt=Object.keys(engine.project.art)[0];paintTile=Object.keys(engine.project.art).find(id=>engine.project.art[id].kind==='tile')||null;brush='1';if(!paintTile)erase=true;$('selectedTile').textContent='TILE: '+(paintTile||'NONE').toUpperCase();applyScene(engine.sceneId);refreshAtlas();refreshEditor();updateSummary();status('Imported valid project '+file.name)}catch(e){status('Import rejected: '+e.message)}finally{$('file').value=''}});
new ResizeObserver(fit).observe($('fit'));
refreshSceneList();engine.render();refreshLayerList();refreshAtlas();refreshEditor();updateSummary();fit();engine.start();setInterval(drawThumbnails,150);
