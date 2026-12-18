<template>
  <div class="stack" @pointermove="turn" @pointerleave="home">
    <svg v-show="!ready" viewBox="0 0 300 280" aria-hidden="true">
      <defs>
        <linearGradient id="bronze"><stop stop-color="#733d25"/><stop offset=".32" stop-color="#ffd6a0"/><stop offset=".72" stop-color="#a85725"/><stop offset="1" stop-color="#ffc294"/></linearGradient>
      </defs>
      <g v-for="i in [2,1,0]" :key="i" :transform="'translate(150 '+(71+i*60)+') scale(1 .46)'">
        <circle cy="30" r="102" fill="#0d1618" stroke="url(#bronze)" stroke-width="8"/>
        <circle r="104" fill="#233639" stroke="#839c99" stroke-width="4"/>
        <circle r="86" fill="none" :stroke="stage===i?'#ff9949':'#91aaa9'" stroke-width="18" stroke-dasharray="5 6"/>
        <circle r="61" fill="#101b1d" stroke="url(#bronze)" stroke-width="10"/>
        <path v-for="k in 12" :key="k" :transform="'rotate('+k*30+')'" d="M0 -57 L24 -15 L6 -24Z" fill="#56716d"/>
        <circle r="19" :fill="stage===i?'#ff9949':'#75bdb0'"/>
      </g>
    </svg>
    <canvas ref="surface" :style="{opacity:ready?1:0}" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
const props=defineProps<{stage:number}>()
const surface=ref<HTMLCanvasElement>()
const ready=ref(false)
let device:ReturnType<typeof import('~/utils/instrument').instrument>
let observer:IntersectionObserver
let size:ResizeObserver
let visible=false
let yaw=0
function render(){
  if(!visible || document.hidden || !device) return
  device.draw(yaw+props.stage*.53,.96+props.stage*.08,.54,props.stage)
  ready.value=true
}
function turn(e:PointerEvent){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect=surface.value!.getBoundingClientRect()
  yaw=((e.clientX-rect.left)/rect.width-.5)*2
  render()
}
function home(){yaw=0;render()}
watch(()=>props.stage,render)
onMounted(()=>{
  size=new ResizeObserver(render)
  size.observe(surface.value!)
  document.addEventListener('visibilitychange',render)
  observer=new IntersectionObserver(async ([entry])=>{
    visible=!!entry?.isIntersecting
    if(!visible || document.hidden) return
    if(!device){
      const {instrument}=await import('~/utils/instrument')
      if(!surface.value || !visible) return
      device=instrument(surface.value)
    }
    render()
  })
  observer.observe(surface.value!)
})
onBeforeUnmount(()=>{
  visible=false
  observer?.disconnect()
  size?.disconnect()
  document.removeEventListener('visibilitychange',render)
  device?.dispose()
})
</script>

<style scoped>
.stack {
  height: clamp(246px, 35vw, 322px);
  position: relative;
  background: radial-gradient(ellipse 33% 8% at 50% 89%, #050b0b, transparent),
    radial-gradient(ellipse, #293c39, transparent 68%);
}
canvas, svg { position: absolute; inset: 0; width: 100%; height: 100%; }
</style>
