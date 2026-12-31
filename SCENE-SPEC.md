# Project schema 1 (stable JSON contract)
A project is an object with:
- schema: integer 1
- title: optional string
- palettes: dictionary ID → array of exactly four six-digit hex colors (0 = lightest recommended, 3 = darkest); 1–16 banks.
- art: dictionary ID → {kind: "tile" | "sprite", palette: palette ID, rows: string[], solid?: boolean}. A tile must be 8x8 with digits 0–3; sprite uses . (transparent) and digits 1–3; dimensions multiples of 8, maximum 64x64.
- animations: dictionary ID → {fps: number in [0.1,30], frames: sprite ID[]} with equal dimensions in every frame.
- scenes: dictionary ID → {width,height,layers}. Width and height are map tile counts, 1–128. Layers array order is draw order. A layer:
  - Tile: {id,type:"tiles",space?:"world"|"screen",visible?:boolean,cells:[tile ID|null,...]} row-major, width*height entries.
  - Entity: {id,type:"entities",space?:"world"|"screen",visible?:boolean,ySort?:boolean,entities:[{id,art OR animation,x,y,flip?:boolean,collider?:{x,y,w,h}}]} x,y are integer pixel coordinates, not tile coordinates. If ySort, sorts by sprite lower edge; collider offset is local to entity; collider makes an object solid. Screen-space layer ignores camera and collision.
IDs lower-case letters then letters/numerals/_/- (max48). IDs unique within each dictionary; layers and entities unique within each scene. Max512 assets/scene entities per layer, 16 layers, 20 scenes. Buffer of hidden layer is still updated for inspection. Built-in validator is the authoritative format check.

Minimal example:
```json
{
  "schema": 1,
  "palettes": {"grass": ["#e7efb7", "#afd486", "#5b9b69", "#315849"]},
  "art": {
    "grass": {"kind":"tile","palette":"grass","rows":["00000000","00001000","00011000","00000000","00000000","01000000","00100000","00000000"]}
  },
  "animations": {},
  "scenes": {"demo": {"width":1,"height":1,"layers":[{"id":"terrain","type":"tiles","cells":["grass"]}]}}
}
```
