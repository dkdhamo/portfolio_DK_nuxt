import type { Walkthrough } from '#shared/architecture'

type Point = [number, number, number]
type Ink = [string, string, string]
const graphite: Ink = ['#405653', '#1c2c2c', '#0b1719']
const copper: Ink = ['#ffd197', '#ed863f', '#924023']
const jade: Ink = ['#bcf4e1', '#5ca99f', '#27615d']
const paper: Ink = ['#eff5df', '#a8cbbf', '#6d9795']
const black: Ink = ['#142729', '#0a1719', '#061214']

// Orthographic camera. Depth is used to order the three modules and visible faces.
export function camera(yaw: number, pitch: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const a = Math.cos(pitch), b = Math.sin(pitch)
  return (x: number, y: number, z: number): Point => {
    const depth = x*s + z*c
    return [350 + x*c - z*s, 198 - y*a + depth*b, depth*a + y*b]
  }
}

export function renderScene(canvas: HTMLCanvasElement, flow: Walkthrough, yaw: number,
  pitch: number, selected: number, location: number, signal: number) {
  const ctx = canvas.getContext('2d')!
  const project = camera(yaw, pitch)
  const scale = canvas.width / 700
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 700, 310)
  function finish(x: number, width: number, ink: Ink) {
    const sheen = ctx.createLinearGradient(x - width/2, 0, x + width/2, 0)
    sheen.addColorStop(0,ink[2])
    sheen.addColorStop(.18,ink[1])
    sheen.addColorStop(.34,ink[0])
    sheen.addColorStop(.65,ink[1])
    sheen.addColorStop(1,ink[2])
    return sheen
  }
  function path(points: Point[], fill: string | CanvasGradient, stroke: string, width = 1) {
    ctx.beginPath()
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, ink: Ink) {
    const l = x-w/2, r = x+w/2, back = z-d/2, front = z+d/2
    const corners = (level: number) => [project(l,level,back),project(r,level,back),
      project(r,level,front),project(l,level,front)] as const
    const high = corners(y+h), low = corners(y)
    for (const i of [yaw > 0 ? 1 : 3, 2] as const) {
      const j = (i+1)%4
      path([high[i],high[j]!,low[j]!,low[i]], ink[i===2 ? 1 : 2], '#071113aa')
    }
    const face = w > 40 ? ctx.createLinearGradient(high[0][0],high[0][1],high[2][0],high[2][1]) : null
    face?.addColorStop(0,ink[0])
    face?.addColorStop(1,ink[1])
    path([...high], face ?? ink[0], '#d6efe947')
  }
  function disk(x: number, y: number, radius: number, height: number, ink: Ink) {
    const ring = (level: number) => Array.from({length: 41}, (_,i) => {
      const angle = i*Math.PI/20 - yaw
      return project(x+radius*Math.cos(angle),level,radius*Math.sin(angle))
    })
    const top = ring(y+height)
    path([...top.slice(0,21), ...ring(y).slice(0,21).reverse()], finish(project(x,y,0)[0],radius*2,ink), '#061616')
    path(top, ink[0], '#effff373')
  }
  for (let i = -14; i <= 14; i++) {
    path([project(i*30,-12,-240),project(i*30,-12,240)], '', '#9ccbc318')
    path([project(-420,-12,i*30),project(420,-12,i*30)], '', '#9ccbc318')
  }
  for (const z of [-7, 0, 7]) {
    path([project(-204,0,z), project(204,0,z)], '', z ? '#457c73' : '#ffac6a', 2)
  }
  if (signal < 1) {
    ctx.shadowColor = '#ffae62'
    ctx.shadowBlur = 14
    box((location-1)*204,1,0,22,4,6,copper)
    ctx.shadowBlur = 0
  }
  const nodes = flow.stages.map((stage,i) => {
    const x = (i-1)*204
    return { x, i, model: stage.model, position: project(x,40,0) }
  })
  for (const {x,i,model} of [...nodes].sort((a,b) => a.position[2]-b.position[2])) {
    const active = i === selected
    const ink = active ? copper : jade
    const weight = Math.max(0,1-Math.abs(location-i))
    const y = 10 + weight * 15
    const [sx,sy] = project(x,-11,0)
    const shadow = ctx.createRadialGradient(sx,sy,8,sx,sy,94)
    shadow.addColorStop(0,'#000a')
    shadow.addColorStop(1,'#0000')
    ctx.fillStyle = shadow
    ctx.fillRect(sx-98,sy-98,196,196)
    ctx.shadowBlur = active ? 21 : 9
    ctx.shadowColor = active ? '#ed82397a' : '#020d0d'
    box(x,-10,0,142,8,104,black)
    ctx.shadowBlur = 0
    box(x,-2,0,138,4,100,ink)
    box(x,2,0,134,8,96,graphite)
    for (const side of [-1,1]) for (let j=0;j<5;j++) box(x+side*60,10,j*13-26,4,1,6,ink)
    for (let j=0;j<3;j++) box(x-12+j*12,4,49,8,3,2,active ? copper : jade)
    if (model === 'store') {
      for (let j=0;j<3;j++) {
        disk(x,y+j*25,46,19,graphite)
        disk(x,y+j*25+17,46,3,ink)
      }
      disk(x,y+70,36,1,black)
      disk(x,y+71,21,2,ink)
    } else if (model === 'terminal') {
      box(x,y,0,62,6,34,ink)
      box(x,y+6,0,15,20,12,graphite)
      box(x,y+23,0,105,64,14,graphite)
      box(x,y+28,8,95,54,3,black)
      for (let j=0;j<4;j++) box(x-33+j*4,y+67-j*10,11,14+8*j,3,2,j===0 ? copper : jade)
      box(x+24,y+34,10,25,4,2,ink)
    } else if (model === 'server') {
      for (let j=0;j<3;j++) {
        const level = y + j*26
        box(x,level,0,98,22,64,graphite)
        box(x,level+2,33,91,16,2,black)
        for (let v=0;v<7;v++) box(x-37+v*6,level+5,35,3,10,1,graphite)
        box(x+28,level+7,35,10,5,2,ink)
      }
      box(x,y+74,0,70,1,39,black)
      box(x,y+75,0,28,3,26,ink)
    } else if (model === 'index') {
      for (let row=-1;row<=1;row++) for (let col=-1;col<=1;col++) {
        const h = [34,52,32,60,84,59,22,39,26][(row+1)*3+col+1]!
        const tone = !row && !col ? copper : jade
        box(x+col*32,y,row*27,26,h,22,graphite)
        box(x+col*32,y+h,row*27,26,5,22,tone)
      }
    } else if (model === 'basket') {
      for (let j=-1;j<=1;j+=2) {
        box(x+j*23,y,0,43,42,50,j>0 ? copper : jade)
        box(x+j*23,y+42,0,10,1,50,paper)
      }
      box(x,y+43,0,94,4,54,ink)
    } else {
      for (let j=0;j<3;j++) {
        const level = y + j*18
        box(x,level,0,83,8,68,j===2 ? paper : ink)
        for (let line=0;line<4;line++) box(x-7,level+8,line*11-19,47,1,3,graphite)
      }
    }
  }
  for (const {x,i} of nodes) {
    const [px,py] = project(x,-8,65)
    ctx.fillStyle = i === selected ? '#ffb474' : '#badad4'
    ctx.font = '600 19px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('0' + (i+1),px, Math.min(300,py+18))
  }
  return nodes.map(node => node.position)
}
