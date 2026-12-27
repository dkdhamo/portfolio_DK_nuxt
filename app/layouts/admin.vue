<template>
  <div class="admin-layout" :style="{ '--brand': accent }">
    <AdminSidebar @drawer="drawer = $event" />
    <main class="admin-main" :inert="drawer">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { defaultHome, type Homepage } from '#shared/home'
/** The studio shows the accent colour that visitors see. */
const { data: published } = await useFetch<Homepage>('/api/content/home', { key: 'published-home' })
const accent = computed(() => (published.value ?? defaultHome()).theme.accent)
const drawer = ref(false)
</script>
<style>
.admin-layout { display: flex; min-height: 100vh; background: #f2f5f4; color: #172827; }
.admin-main { margin-left: 240px; flex: 1; padding: 32px; min-width: 0; }
@media (max-width: 1024px) {
  /* Top padding clears the fixed hamburger toggle (44px, top:14/left:14)
     that AdminSidebar renders at this width. */
  .admin-main { margin-left: 0; padding: 76px 16px 16px; }
}
.admin-card {
  background: #fff;
  border-radius: 8px;
  padding: clamp(16px, 2vw, 28px); border: 1px solid #dfe6e4;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
  margin-bottom: 24px;
}
.admin-title { font-size: 22px; font-weight: 700; margin-bottom: 20px; color: #153735; }
/* Wraps every <table class="admin-table"> — cards on mobile are narrower
   than a table with 4+ columns of text plus Edit/Delete buttons, so let it
   scroll horizontally inside its own card instead of breaking out of it. */
.admin-table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.admin-table { width: 100%; border-collapse: collapse; }
.admin-table th, .admin-table td { padding: 10px 14px; border-bottom: 1px solid #eee; text-align: left; font-size: 14px; white-space: nowrap; }
.admin-table th { background: #f8f8f8; font-weight: 600; color: #444; }
@media (max-width: 1024px) {
  .admin-table th, .admin-table td { padding: 8px 10px; font-size: 13px; }
}
.admin-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 42px; padding: 8px 16px; border-radius: 6px; border: none; cursor: pointer; font-size: 13px; font-weight: 500; transition: 0.2s; }
.admin-btn-primary { background: #153735; color: #fff; }
.admin-btn-primary:hover { background: #235950; }
.admin-btn-danger { background: #dc3545; color: #fff; }
.admin-btn-danger:hover { background: #c82333; }
.admin-btn-secondary { background: #eee; color: #333; }
.admin-btn-secondary:hover { background: #ddd; }
.admin-input { width: 100%; padding: 8px 12px; border: 1px solid #849897; border-radius: 6px; font-size: 14px; margin-bottom: 12px; }
.admin-input:focus { outline: none; border-color: #153735; }
.admin-label { font-size: 13px; font-weight: 600; color: #444; display: block; margin-bottom: 4px; }
.admin-hint { font-weight: 400; color: #526361; font-size: 12px; margin-left: 6px; }
.admin-section-title { font-size: 16px; font-weight: 700; margin: 24px 0 12px; color: #153735; }
.admin-form-group { margin-bottom: 16px; }
.admin-alert-success { background: #d4edda; color: #155724; padding: 10px 16px; border-radius: 6px; font-size: 14px; }
.admin-alert-error { background: #f8d7da; color: #721c24; padding: 10px 16px; border-radius: 6px; font-size: 14px; }
.admin-main { max-width: 1440px; overflow-wrap: anywhere; }
.admin-main :is(input, textarea, select, .admin-btn):focus-visible { outline: 3px solid #25776a; outline-offset: 2px; }
.admin-btn:disabled { opacity: .55; cursor: default; }
.admin-main a.admin-btn { text-decoration: none; }
.admin-title { font-size: clamp(1.6rem, 3vw, 2.25rem); letter-spacing: -.04em; }
@media(max-width: 1024px) { .admin-input { font-size: 16px; } }

.admin-layout { background:#f1f5f4; font-family:system-ui,sans-serif; }
.admin-main { width:100%; padding-bottom:calc(36px + env(safe-area-inset-bottom)); }
.admin-main .admin-card { border-radius:16px; box-shadow:0 3px 12px #132e2607; border-color:#d5e2dd; }
.admin-main .admin-title { font-weight:700; line-height:1.25; }
.admin-main .admin-input { font:400 16px/1.45 system-ui,sans-serif; min-height:46px; color:#132f2c; background:#fcfefd; border:1px solid #829a92; border-radius:9px; max-width:100%; }
.admin-main .admin-label { color:#203d37; font-size:14px; }
.admin-main .admin-btn { display:inline-flex; align-items:center; justify-content:center; border-radius:9px; padding:10px 15px; font-size:14px; font-weight:600; line-height:1.4; }
.admin-main button, .admin-main summary, .admin-main a.admin-btn { min-height:44px; min-width:44px; cursor:pointer; touch-action:manipulation; }
.admin-main button:disabled { cursor:default; }
.admin-main .admin-btn-secondary { color:#16433c; background:#e4efeb; }
.admin-main .admin-btn-danger { color:#932e29; background:#fce9e7; }
.admin-main .admin-btn-primary { background:#12473e; color:#fff; }
.admin-main a:not(.admin-btn,.admin-dash-card,.studio a) { color:#095e53; text-decoration:underline; text-underline-offset:3px; }
.admin-main summary { line-height:1.45; padding-block:10px; }
.admin-layout :is(a,button,summary,input,select,textarea):focus-visible { outline:3px solid #137e70; outline-offset:3px; scroll-margin-block:88px 144px; }
/* The old library draws an orange ring after a click. Only the keyboard needs one. */
.admin-layout :is(a,button):focus:not(:focus-visible) { outline:none; }
.admin-main code { color:#12473e; }
.admin-main .admin-table td { white-space:normal; overflow-wrap:anywhere; vertical-align:middle; }
.admin-main .admin-table td:last-child { min-width:180px; }
.admin-main .admin-table td .admin-btn { margin-block:3px; }
.admin-main input[type=checkbox] { width:20px; height:20px; vertical-align:middle; accent-color:#176157; }
.admin-main .admin-search { display:block; max-width:540px; font-weight:600; margin-bottom:12px; }
.admin-main .admin-search input { margin-top:6px; }
.admin-main .admin-card .row > div { min-width:0; }
.admin-main .admin-card .row > div:has(>button:only-child) { min-width:108px; }
@media(max-width:1100px) {
  .admin-main .admin-card .row > [class*=col-md-] { flex:0 0 50%; max-width:50%; }
  .admin-main .admin-card .row > .col-md-12 { flex-basis:100%; max-width:100%; }
}
@media(max-width:640px) {
  .admin-main { padding-inline:12px; }
  .admin-main .row { margin-inline:-6px; }
  .admin-main .row > div { padding-inline:6px; }
  .admin-main .admin-card { padding:15px; margin-bottom:16px; }
  .admin-main .admin-card .row > [class*=col-] { flex:0 0 100%; max-width:100%; }
}
@media(max-width:1100px) {
  .admin-main .admin-table:not(.wide), .admin-main .admin-table:not(.wide) tbody { display:block; }
  .admin-main .admin-table:not(.wide) thead { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
  .admin-main .admin-table:not(.wide) tr { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); padding:10px 0; gap:8px; border-bottom:1px solid #dce7e3; }
  .admin-main .admin-table:not(.wide) td { border:none; padding:0; min-width:0; }
  .admin-main .admin-table:not(.wide) td:first-child,.admin-main .admin-table:not(.wide) td:last-child { grid-column:1/-1; }
  .admin-main .admin-table td .admin-input { width:100% !important; }
}
.admin-main .admin-table.wide, .admin-main .wide tbody { display:block; }
.admin-main .wide thead { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
.admin-main .wide tr { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr)); gap:10px; border-bottom:1px solid #cbdcd7; padding-block:16px; }
.admin-main .admin-table.wide td { min-width:0; padding:0; border:none; }
.admin-main .admin-table.wide td::before { content:attr(data-label); display:block; font-size:12px; color:#516660; font-weight:600; }
@media(max-width:1100px) {
 .admin-main .admin-table td::before { content:attr(data-label); display:block; font-size:12px; font-weight:600; color:#516660; }
}
@media(prefers-reduced-motion:no-preference){
 .admin-main .admin-btn { transition: background-color .18s, transform .18s, box-shadow .18s; }
 .admin-main .admin-btn:hover { transform:translateY(-1px); box-shadow:0 3px 9px #133c3426; }
 .admin-main .admin-btn:active { transform:scale(.97); }
}
@media(prefers-reduced-motion:reduce){ .admin-layout * { animation:none!important; transition:none!important; } }
.admin-main .admin-table-wrap { min-width:0; }
.admin-main .wide tr > td { overflow-wrap:anywhere; white-space:normal; }
.admin-main .admin-card :is(.admin-btn,.admin-input) { max-width:100%; }
.admin-main :is(summary,button,a) { scroll-margin-block:84px 138px; }
.admin-main .admin-card .row .col-md-1 { min-width:100px; }
.admin-main .admin-table tr:has(.admin-input) td:last-child { min-width:0; }
@media(max-width:640px){
  .admin-main .admin-table.wide tr { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
</style>
