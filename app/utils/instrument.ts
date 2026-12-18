// A section through a radial search instrument. Z is the spindle axis.
// Each vertex carries the material and retrieval stage for a single batched draw.
const tau = 2 * Math.PI
type Point = [number, number, number]

function machine(segments: number) {
  const vertices: number[] = []
  let level = 0
  const polar = (a: number, r: number, z: number): Point => [r * Math.cos(a), r * Math.sin(a), z]
  function quad(a: Point, b: Point, c: Point, d: Point, material: number) {
    for (const v of [a,b,c,a,c,d]) vertices.push(...v, material, level)
  }
  function rim(inner: number, outer: number, z: number, h: number, mat: number,
    start = 0, span = tau, bevel = .009) {
    const n = Math.max(1, Math.ceil(segments * span / tau))
    const edge = Math.min(bevel, h * .4, (outer - inner) * .3)
    function profile(a: number) {
      return [polar(a,inner,z), polar(a,inner,z+h-edge), polar(a,inner+edge,z+h),
        polar(a,outer-edge,z+h), polar(a,outer,z+h-edge), polar(a,outer,z)]
    }
    let p = profile(start)
    for (let i = 1; i <= n; i++) {
      const q = profile(start + i * span / n)
      for (let j = 0; j < 5; j++) quad(p[j]!, q[j]!, q[j+1]!, p[j+1]!, mat)
      if (span < tau) {
        if (i === 1) quad(p[0]!,p[2]!,p[3]!,p[5]!,mat)
        if (i === n) quad(q[0]!,q[2]!,q[3]!,q[5]!,mat)
      }
      p = q
    }
  }
  function repeat(count: number, fn: (a:number, i:number)=>void) {
    for (let i=0; i<count; i++) fn(i*tau/count, i)
  }

  // Optical encoder, ceramic scale, overlapping iris leaves and a copper pupil.
  rim(.68,.955,0,.125,0)
  rim(.929,.965,.03,.065,1)
  rim(.902,.945,.12,.035,2)
  rim(.665,.69,.07,.092,1)
  rim(.696,.709,.12,.025,3)
  repeat(72,(a,i)=>{
    const r = i%6===0 ? .73 : .803
    quad(polar(a,r,.128),polar(a+.012,r,.128),polar(a+.012,.876,.128),polar(a,.876,.128), i%6===0?1:2)
  })
  repeat(12,(a,i)=>{
    const z=.073+i*.0003
    quad(polar(a,.665,z),polar(a+.51,.665,z),polar(a+1.22,.265,z),polar(a+.71,.265,z), i%2?4:0)
    quad(polar(a,.665,z+.002),polar(a+.01,.665,z+.002),polar(a+.72,.265,z+.002),polar(a+.71,.265,z+.002),2)
  })
  rim(.238,.274,.02,.081,1)
  rim(0,.239,-.02,.055,5)
  repeat(6,a=>rim(.958,.984,.01,.113,0,a,.29))
  // An addressable bank of document slots.
  level = 1
  rim(.28,.83,-.085,.16,0)
  rim(.22,.32,-.1,.246,1)
  rim(.34,.80,.071,.024,4)
  repeat(24,(a,i)=>{
    rim(.53,.94,-.086,.198,i===0?6:i%6===0?1:4,a,.209)
    rim(.82,.923,.111,.018,i===0?7:0,a+.02,.16)
  })
  rim(.944,.96,-.034,.049,3)
  // Output drum, heat sink and three brass standoffs.
  level = 2
  rim(0,.922,-.16,.245,0)
  rim(.22,.82,.081,.04,4)
  rim(.16,.25,.074,.076,1)
  for(let i=0;i<3;i++) rim(.88,.996,-.129+i*.066,.034,i===1?1:2)
  rim(.81,.951,.064,.07,0)
  rim(.775,.814,.085,.045,3)
  repeat(12,a=>rim(.85,.936,.128,.021,1,a,.064))
  rim(0,.142,.069,.288,5)
  return new Float32Array(vertices)
}

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 part;
uniform vec4 pose;
uniform float aspect;
out vec3 world;
out vec3 local;
flat out vec2 tag;
void main(){
  tag=part;
  local=position;
  float a=pose.x+part.y*.34;
  float t=pose.y;
  vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
  // Lift the matching slot out of the index when a passage is found.
  float matchWeight=max(0.,1.-abs(pose.w-1.));
  if(part.x>=6.)
    p*=1.+matchWeight*.15;
  float h=position.z+(1.-part.y)*pose.z;
  world=vec3(p.x,p.y*cos(t)+h*sin(t),-p.y*sin(t)+h*cos(t));
  float w=1.-world.z*.105;
  gl_Position=vec4(world.xy*vec2(1./aspect,1.)*min(.82,aspect*.82)/(1.+max(0.,pose.z-.39)*.53),-world.z*.29,w);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 world;
in vec3 local;
flat in vec2 tag;
uniform vec4 pose;
uniform float pulse;
out vec4 color;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 v=normalize(vec3(0.,0.,9.5)-world);
  vec3 r=reflect(-v,n);
  float m=tag.x==6.?1.:tag.x==7.?0.:tag.x;
  float radius=length(local.xy);
  float selected=max(0.,1.-abs(tag.y-pose.w));
  vec3 copper=vec3(.98,.47,.185);
  vec3 base=m<.5?vec3(.115,.17,.18):m<1.5?copper:m<2.5?vec3(.62,.73,.72):m<3.5?copper:m<4.5?vec3(.25,.36,.36):vec3(.09,.27,.25);
  float key=max(0.,dot(n,normalize(vec3(-.54,.84,.48))));
  float fresnel=pow(clamp(1.-dot(n,v),0.,1.),3.);
  float softbox=smoothstep(.68,.98,dot(r,normalize(vec3(-.25,.93,-.3))));
  float strip=pow(max(0.,1.-abs(r.x-.66)),12.);
  float grain=.023*sin(radius*680.)+.013*sin(local.z*490.);
  float ao=mix(.64,1.,smoothstep(.3,.94,radius));
  vec3 surface=base*(.42+key*.85+grain)*ao;
  // Brushed metal scatters a strip light across the grain.
  vec2 radial=local.xy/max(radius,.001);
  float brush=pow(abs(dot(radial,vec2(.87,-.49))),9.);
  float grazing=1.-smoothstep(.28,.74,n.y);
  surface+=(softbox*.4*grazing+strip*.55+fresnel*.36)*mix(base,vec3(1.),.35);
  surface+=brush*max(n.y,0.)*mix(base,vec3(1.),.25)*.58;
  surface*=mix(.48,1.,smoothstep(.45,.94,radius)+float(tag.y==0.)*(1.-smoothstep(.45,.94,radius)));
  if(m==0. && radius>.72) surface*=.78;
  if(m==5.) {
    float lens=smoothstep(.02,.24,radius);
    surface=mix(vec3(.02,.07,.065),vec3(.12,.46,.41),lens);
    surface+=vec3(.5,.8,.74)*smoothstep(.93,1.,dot(radial,vec2(-.68,.73)))*lens;
  }
    if(m==3.||m==5.) surface=mix(surface,vec3(1.,.59,.23),selected*(m==3.?1.:smoothstep(.045,.23,radius)));
  float sweep=abs(fract(atan(local.y,local.x)*.159155-pulse+.5)-.5);
  float band=smoothstep(.87,.95,radius);
  float signal=(1.-smoothstep(.01,.14,sweep))*sin(3.14159*pulse);
  surface+=selected*band*(vec3(.38,.155,.035)+signal*vec3(.92,.76,.55));
  if(tag.x>=6.)
    surface+=selected*vec3(.77,.41,.16);
  surface=surface/(.99+.28*surface);
  color=vec4(surface,1.);
}`

export function instrument(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2',{alpha:true, antialias:true, powerPreference:'low-power'})
  if (!gl) return
  const program=gl.createProgram()
  const buffer=gl.createBuffer()
  if (!program || !buffer) return
  function dispose() {
    gl?.deleteBuffer(buffer)
    gl?.deleteProgram(program)
  }
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(kind)
    if(!shader){ dispose(); return }
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){ dispose(); return }
  gl.useProgram(program)
  const data=machine(96)
  const count=data.length/5
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
  gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12)
  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.enable(gl.DEPTH_TEST)
  const pose=gl.getUniformLocation(program,'pose')
  const pulse=gl.getUniformLocation(program,'pulse')
  const aspect=gl.getUniformLocation(program,'aspect')
  return {dispose,draw(angle:number,tilt:number,spread:number,stage:number,progress:number){
    const d=Math.min(devicePixelRatio,1.75)
    const w=Math.round(canvas.clientWidth*d), h=Math.round(canvas.clientHeight*d)
    if(!w || !h) return
    if(w!==canvas.width || h!==canvas.height){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform1f(pulse,progress)
    gl.uniform4f(pose,angle,tilt,spread,stage)
    gl.uniform1f(aspect,w/h)
    gl.drawArrays(gl.TRIANGLES,0,count)
  }}
}
