import json, random, pathlib
from PIL import Image, ImageDraw
P={
 "grass":["#e7efb7","#afd486","#5b9b69","#315849"],
 "water":["#d8f0e7","#8fc9dd","#558bb5","#314c79"],
 "earth":["#f4e6b7","#dfbd80","#b68b63","#72554d"],
 "berry":["#fff0ce","#f8bdab","#bc729d","#594372"],
 "stone":["#d6dfce","#a1b7ad","#657d83","#354955"],
 "hero":["#fff1d0","#fcd49b","#6d91c4","#343452"],
 "forest":["#dbeabb","#a8ca78","#518e5e","#274b44"],
 "gold":["#fff0b1","#ffcf6c","#b87e4d","#594253"],
 "dungeon":["#c5cbd1","#8492ac","#4b5874","#272d43"],
 "violet":["#fce6da","#dbe0fa","#887db4","#3e365b"],
 "lava":["#ffeaa2","#ffb25c","#cb6256","#6a405a"],
}
A={}
def tile(id,p,rows,solid=False):
 assert len(rows)==8 and all(len(x)==8 and set(x)<=set('0123') for x in rows),(id,rows)
 A[id]={"kind":"tile","palette":p,"rows":rows,"solid":solid}
def pat(id,p,rows,solid=False):tile(id,p,rows.strip().split(),solid)
def sprite(id,p,w,h,paint):
 im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im);paint(d)
 rows=[''.join('.' if v==0 else str(v) for v in [im.getpixel((x,y)) for x in range(w)]) for y in range(h)]
 assert all(set(x)<=set('.123') for x in rows)
 A[id]={"kind":"sprite","palette":p,"rows":rows}
def sp(id,p,rows):
 rows=rows.strip().split()
 assert all(len(x)==len(rows[0]) and set(x)<=set('.123') for x in rows),id
 A[id]={"kind":"sprite","palette":p,"rows":rows}
pat("grass","grass","00000000 00001000 00011000 00000000 00000000 01000000 00100000 00000000")
pat("grass_b","grass","00000000 01000000 00100000 00000000 00001000 00011000 00000000 00000000")
pat("grass_c","grass","00000000 00000000 00000000 00100000 01100000 00000000 00000000 00000000")
pat("trail","earth","11111111 11111111 11211111 11111111 11111111 11111211 11111111 11111111")
pat("trail_b","earth","11111111 11111111 11111121 11111111 11111111 12111111 11111111 11111111")
pat("water","water","11111111 11111111 22221111 11111111 11111111 11112222 11111111 11111111",True)
pat("water_b","water","11111111 11222211 11111111 11111111 22211111 11111111 11111111 11111111",True)
pat("stone_floor","stone","00111110 01111111 11111111 11111110 01111100 11111111 11111111 00111110")
pat("stone_floor_b","stone","11111111 00111111 01111000 11111111 11111101 11111111 11110001 11111111")
pat("dungeon_floor","dungeon","11111111 10000001 10111101 10111101 10111101 10111101 10000001 11111111")
pat("dungeon_floor_b","dungeon","11111111 10000001 10111101 10111101 10111101 10111201 10000001 11111111")
pat("wall","dungeon","33333333 22222223 22222223 33333333 32222222 32222222 33333333 33333333",True)
pat("wall_top","dungeon","33333333 31111113 31111113 31111113 31111113 31111113 31111113 33333333",True)
pat("lava","lava","22222222 22111122 22222222 22222222 11222222 22222211 22222222 22222222",True)
pat("lava_b","lava","22222222 22211122 22222222 11222222 22222222 22222222 22221122 22222222",True)
pat("wood","earth","22222222 21111111 21111111 21111111 22222222 11112111 11112111 11112111")
pat("cobble","stone","32333323 21222212 21222212 32333323 33323333 22212222 22212222 33323333")
pat("fence","earth","33333333 32111223 32111223 33333333 32111223 32111223 33333333 30000003",True)
sp("flower","berry", """........ ...2.... ..212... ...2.... ...3.... ..33.... ...3.... ........""")
sp("reed","forest", """........ .3...3.. .3..13.. .33.13.. ..3333.. ..333... ...33... ........""")
sp("stone","stone", """........ ..333... .31113.. 3111123. 3111223. .32223.. ..333... ........""")
sp("heart","berry", """.33..33. 31133113 31111113 31111113 .311113. ..3113.. ...33... ........""")
sp("coin","gold", """..3333.. .311113. 31211213 31211213 31211213 31111113 .311113. ..3333..""")
sp("spark","gold", """...3.... ...1.... ..312... 3111113. ..312... ...1.... ...3.... ........""")
sp("chest","gold", """........ ..3333.. .311113. 33333333 31121113 33333333 32222223 33333333""")
sp("chest_open","gold", """.333333. .322223. .311113. 33333333 31111113 33333333 32222223 33333333""")
sp("shrub","forest", """..3333.. .311113. 31112113 31222223 31122113 32222223 .333333. ........""")
sp("mushroom","berry", """..3333.. .311113. 31121113 31111113 .333333. ...12... ..3123.. ..3333..""")
sp("key","gold", """..333... .31113.. .31313.. .31113.. ..333... ...13... ...133.. ...33...""")
sp("torch_a","gold", """...2.... ..212... ..2112.. ...32... ...3.... ...3.... ...3.... ..333...""")
sp("torch_b","gold", """..2..... ..12.... ..112... ...3.... ...3.... ...3.... ...3.... ..333...""")
sp("slime_a","forest", """........ ........ ..3333.. .311113. 31111113 31311313 32222223 .333333.""")
sp("slime_b","forest", """........ ..3333.. .311113. 31111113 31311313 32222223 .322223. ..3333..""")
def tree(d):
 d.rectangle((6,9,9,15),fill=3);d.rectangle((7,10,8,13),fill=2)
 d.polygon([(6,0),(9,0),(11,2),(13,2),(13,4),(15,6),(15,9),(13,12),(3,12),(0,9),(0,6),(2,5),(2,3),(4,3)],fill=3)
 d.polygon([(6,1),(9,1),(11,4),(13,4),(14,7),(13,9),(11,11),(4,11),(1,8),(1,6),(3,5),(3,4)],fill=2)
 d.polygon([(6,2),(9,2),(10,4),(12,5),(12,7),(10,9),(4,9),(3,7),(3,5),(5,4)],fill=1)
 d.rectangle((5,4,6,5),fill=2);d.rectangle((10,6,11,7),fill=2);d.rectangle((3,8,4,9),fill=2)
sprite("tree","forest",16,16,tree)
def roof(d):
 d.polygon([(0,15),(0,12),(4,8),(8,4),(15,0),(17,0),(24,4),(28,8),(31,12),(31,15)],fill=3)
 d.polygon([(2,13),(5,9),(9,5),(15,2),(17,2),(23,5),(27,9),(30,13)],fill=2)
 for y in range(5,13,4):
  x=max(3,15-y)
  d.line((x,y,31-x,y),fill=1,width=1)
 d.rectangle((1,13,30,14),fill=1)
sprite("roof","berry",32,16,roof)
def house(d):
 d.rectangle((2,0,29,15),fill=3);d.rectangle((3,0,28,14),fill=1)
 for y in (4,8,12):d.line((3,y,28,y),fill=2)
 d.rectangle((12,4,19,15),fill=3);d.rectangle((13,5,18,15),fill=2);d.point((17,10),fill=1)
 for x in (5,22):
  d.rectangle((x,3,x+5,8),fill=3);d.rectangle((x+1,4,x+4,7),fill=2);d.line((x+3,4,x+3,7),fill=3)
sprite("house","earth",32,16,house)
def arch(d):
 d.rectangle((0,4,15,15),fill=3);d.rectangle((1,5,14,14),fill=2)
 d.polygon([(2,4),(5,1),(10,1),(13,4),(13,15),(10,15),(10,7),(5,7),(5,15),(2,15)],fill=1)
 d.rectangle((6,8,9,15),fill=3)
sprite("gate","stone",16,16,arch)
def hero(d,step):
 # 16x16 pixel character, dark silhouette, readable at native resolution.
 d.rectangle((5,1,10,2),fill=3);d.rectangle((4,3,11,7),fill=3)
 d.rectangle((5,3,10,6),fill=1);d.rectangle((5,3,10,3),fill=2)
 d.point((6,5),fill=3);d.point((9,5),fill=3);d.rectangle((6,7,9,8),fill=3)
 d.rectangle((4,8,11,12),fill=3);d.rectangle((5,8,10,11),fill=2)
 d.rectangle((3,9,4,11),fill=1);d.rectangle((11,9,12,11),fill=1)
 d.rectangle((5,13,7,14 if step else 15),fill=3);d.rectangle((9,13,11,15 if step else 14),fill=3)
sprite("hero_a","hero",16,16,lambda d:hero(d,False))
sprite("hero_b","hero",16,16,lambda d:hero(d,True))
def banner(d):
 d.rectangle((0,0,31,7),fill=3);d.rectangle((1,1,30,6),fill=2)
 d.rectangle((2,2,29,5),fill=3)
sprite("hud_bar","violet",32,8,banner)
def sign(d):
 d.rectangle((2,1,13,7),fill=3);d.rectangle((3,2,12,6),fill=1);d.line((4,4,11,4),fill=2);d.rectangle((7,7,8,14),fill=3)
sprite("sign","earth",16,16,sign)
anim={"hero_walk":{"fps":8,"frames":["hero_a","hero_b"]},"slime_idle":{"fps":2,"frames":["slime_a","slime_b"]},"torch_flicker":{"fps":5,"frames":["torch_a","torch_b"]}}
def E(id,art,x,y,collider=None,animation=False):
 e={"id":id,"animation" if animation else "art":art,"x":x,"y":y}
 if collider:e['collider']={"x":collider[0],"y":collider[1],"w":collider[2],"h":collider[3]}
 return e
def TL(id,rows):return {"id":id,"type":"tiles","cells":[v for r in rows for v in r],"visible":True}
def EL(id,entities,space="world",sort=False):return {"id":id,"type":"entities","space":space,"entities":entities,"ySort":sort,"visible":True}
def scene(w,h,layers):return {"width":w,"height":h,"layers":layers}
def village():
 w,h=24,20;r=random.Random(14)
 ground=[[r.choice(["grass","grass_b","grass_c"]) for x in range(w)]for y in range(h)]
 road=[[None]*w for _ in range(h)];edge=[[None]*w for _ in range(h)]
 for y in range(h):
  for x in range(w):
   if x<1 or y<1 or x>=w-1 or y>=h-1 or (x>=16 and y>=12) or (x>=20 and y>=9):ground[y][x]=r.choice(["water","water_b"])
   elif 9<=x<=10 or 10<=y<=11:road[y][x]=r.choice(["trail","trail_b"])
 # cottage approach and paved little plaza
 for y in range(8,10):
  for x in range(4,9):road[y][x]="stone_floor"
 for x in range(13,16):road[6][x]="wood"
 # fence segments
 for x in (3,4,5,14,15):edge[13][x]="fence"
 objects=[E("cottage","house",32,48,(2,0,28,14)),E("sign","sign",64,64,(6,9,4,6)),E("treasure","chest",104,74,(0,2,8,6))]
 for n,(x,y) in enumerate([(16,16),(32,8),(56,16),(104,8),(120,24),(136,16),(152,32),(16,104),(32,120),(48,112),(104,112),(112,128),(144,64),(168,40)]):
  objects.append(E("tree"+str(n),"tree",x,y,(6,10,4,6)))
 for n,(x,y) in enumerate([(16,56),(48,80),(32,92),(112,50),(128,86),(16,136),(64,128),(96,58),(136,40),(152,100)]):objects.append(E("flora"+str(n),r.choice(["flower","shrub","mushroom","stone"]),x,y))
 actors=[E("player","hero_walk",72,82,(5,12,7,4),True),E("slime","slime_idle",112,91,(1,4,6,4),True)]
 roof=[E("roof","roof",32,34)]
 hud=[E("bar","hud_bar",4,4),E("heart1","heart",6,4),E("heart2","heart",16,4),E("heart3","heart",26,4),E("coin","coin",146,4)]
 return scene(w,h,[TL("terrain",ground),TL("paths",road),TL("collision_props",edge),EL("objects",objects,sort=True),EL("actors",actors,sort=True),EL("foreground",roof),EL("window",hud,"screen")])
def dungeon():
 w,h=24,20;r=random.Random(17)
 g=[[r.choice(["dungeon_floor","dungeon_floor_b"])for x in range(w)]for y in range(h)]
 walls=[[None]*w for _ in range(h)];floor=[[None]*w for _ in range(h)]
 for y in range(h):
  for x in range(w):
   if x<1 or y<1 or x>=w-1 or y>=h-1:walls[y][x]="wall_top"
   elif (y in (5,14) and x not in range(9,12)) or (x in (6,15) and 6<y<14 and y!=10):walls[y][x]="wall"
   elif (x>16 and y>6 and y<14) or (x<5 and y>6 and y<14):floor[y][x]=r.choice(["lava","lava_b"])
 for x in range(8,13):floor[10][x]="cobble"
 objects=[E("gate","gate",72,16,(1,6,14,10)),E("treasure","chest",104,96,(0,2,8,6)),E("key","key",80,60)]
 for i,(x,y) in enumerate([(8,40),(48,40),(120,40),(152,40),(48,108),(120,108)]):
  objects.append(E("torch"+str(i),"torch_flicker",x,y,None,True))
 actors=[E("player","hero_walk",72,76,(5,12,7,4),True),E("slime","slime_idle",104,72,(1,4,6,4),True)]
 hud=[E("bar","hud_bar",4,4),E("heart1","heart",6,4),E("heart2","heart",16,4),E("heart3","heart",26,4),E("coin","coin",146,4)]
 return scene(w,h,[TL("terrain",g),TL("hazards",floor),TL("walls",walls),EL("objects",objects,sort=True),EL("actors",actors,sort=True),EL("foreground",[]),EL("window",hud,"screen")])
project={"schema":1,"title":"Pocket Worlds","palettes":P,"art":A,"animations":anim,"scenes":{"village":village(),"dungeon":dungeon()}}
out=pathlib.Path(__file__).parent
(out/'project.json').write_text(json.dumps(project,indent=2),encoding='utf-8')
(out/'project.js').write_text('globalThis.PocketProject = '+json.dumps(project,separators=(',',':'))+';\n',encoding='utf-8')
print(len(A),"assets",len(P),"palettes",len(anim),"animations")
