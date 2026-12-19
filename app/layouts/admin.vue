<template>
  <div class="admin-layout">
    <AdminSidebar />
    <main class="admin-main">
      <slot />
    </main>
  </div>
</template>

<style>
.admin-layout { display: flex; min-height: 100vh; background: #f2f5f4; color: #172827; }
.admin-main { margin-left: 240px; flex: 1; padding: 32px; min-width: 0; }
@media (max-width: 768px) {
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
@media (max-width: 768px) {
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
@media(max-width: 768px) { .admin-input { font-size: 16px; } }
</style>
