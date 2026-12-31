import {readFileSync,writeFileSync} from 'node:fs';
const project=JSON.parse(readFileSync(new URL('./examples/project.json',import.meta.url),'utf8'));
const moduleText='globalThis.PocketProject = '+JSON.stringify(project)+';\n';
writeFileSync(new URL('./examples/project.js',import.meta.url),moduleText);
for(const [source,dest] of [['lab.html','Pixel-Pocket-Lab.html'],['game.html','Pocket-Worlds-Game.html']]){
 let html=readFileSync(new URL(source,import.meta.url),'utf8');
 html=html.replace('<link rel="stylesheet" href="lab.css">','<style>'+readFileSync(new URL('lab.css',import.meta.url),'utf8')+'</style>');
 for(const name of ['src/engine.js','examples/project.js','lab.js']){
  const tag='<script src="'+name+'"></script>';
  if(html.includes(tag))html=html.replace(tag,()=>'<script>'+readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('</script','<\\/script')+'</script>');
 }
 writeFileSync(new URL(dest,import.meta.url),html);
}
