<template>
  <button
    ref="trigger" class="admin-menu-toggle"
    type="button"
    :aria-expanded="open"
    aria-controls="admin-sidebar"
    aria-label="Toggle admin menu"
    @click="open = !open"
  >
    <i class="fa" :class="open ? 'fa-times' : 'fa-bars'" aria-hidden="true"></i>
  </button>

  <div v-if="open" class="admin-sidebar-backdrop" @click="open = false"></div>

  <nav id="admin-sidebar" aria-label="Admin sections" @keydown.esc="dismiss" class="admin-sidebar" :class="{ 'admin-sidebar--open': open }">
    <div class="admin-sidebar-brand">
      <span>DK / Studio</span>
    </div>
    <ul class="admin-nav list-unstyled">
      <li>
        <NuxtLink to="/admin" exact-active-class="active">
          <i class="fa fa-tachometer"></i> Dashboard
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/analytics" active-class="active">
          <i class="fa fa-bar-chart"></i> Analytics
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/home" active-class="active">
          <i class="fa fa-home" aria-hidden="true"></i> Homepage
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/personal" active-class="active">
          <i class="fa fa-user"></i> Personal Info
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/skills" active-class="active">
          <i class="fa fa-pie-chart"></i> Skills
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/experience" active-class="active">
          <i class="fa fa-briefcase"></i> Experience
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/projects" active-class="active">
          <i class="fa fa-folder"></i> Projects
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/resume" active-class="active">
          <i class="fa fa-file-pdf-o"></i> Resume
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/admin/contacts" active-class="active">
          <i class="fa fa-envelope"></i> Messages
        </NuxtLink>
      </li>
      <li><NuxtLink to="/admin/media" active-class="active"><i class="fa fa-picture-o" aria-hidden="true"></i> Media library</NuxtLink></li>
      <li><NuxtLink to="/admin/activity" active-class="active"><i class="fa fa-history" aria-hidden="true"></i> Activity</NuxtLink></li>
    </ul>
    <div class="admin-sidebar-footer">
      <a :href="user?.avatar" class="admin-user-info" v-if="user">
        <img v-if="user.avatar" :src="user.avatar" alt="" class="admin-avatar" />
        <span>{{ user.name || user.login }}</span>
      </a>
      <a href="/auth/logout" class="admin-logout">
        <i class="fa fa-sign-out"></i> Logout
      </a>
    </div>
  </nav>
</template>

<script setup lang="ts">
const { user } = useUserSession()

const trigger = ref<HTMLButtonElement>()
const open = ref(false)
function dismiss() {
  if (!open.value) return
  open.value = false
  trigger.value?.focus()
}
const route = useRoute()
watch(() => route.path, () => { open.value = false })
</script>

<style scoped>
.admin-sidebar {
  position: fixed;
  top: 0; left: 0;
  width: 240px;
  height: 100vh; height: 100dvh;
  background: #101b1c;
  display: flex;
  flex-direction: column;
  padding: 0;
  z-index: 1000;
  overflow-y: auto;
}
.admin-sidebar-brand {
  padding: 20px 24px;
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  border-bottom: 1px solid #304345;
  letter-spacing: 1px; color: #ffad76;
  text-transform: uppercase;
}
.admin-nav { flex: 1; padding: 12px 0; }
.admin-nav li a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px;
  color: #aaa;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s;
}
.admin-nav li a:hover,
.admin-nav li a.active { color: #fff; background: #253735; box-shadow: inset 4px 0 #ff914e; }
.admin-nav li a .fa { width: 18px; text-align: center; }
.admin-sidebar-footer {
  padding: 16px 24px;
  border-top: 1px solid #304345;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.admin-user-info {
  display: flex; align-items: center; gap: 10px;
  color: #ccc; text-decoration: none; font-size: 13px;
}
.admin-avatar { width: 32px; height: 32px; border-radius: 50%; }
.admin-logout { color: #aaa; text-decoration: none; font-size: 13px; }
.admin-logout:hover { color: #fff; }

.admin-menu-toggle { display: none; }
.admin-sidebar-backdrop { display: none; }

@media (max-width: 768px) {
  .admin-sidebar-brand { padding-left: 76px; }
  .admin-sidebar {
    width: 260px;
    transform: translateX(-100%);
    visibility: hidden;
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.35);
  }

  .admin-sidebar--open {
    visibility: visible;
    transform: translateX(0);
  }

  .admin-menu-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    position: fixed;
    top: 14px;
    left: 14px;
    z-index: 1001;
    width: 44px;
    height: 44px;
    border-radius: 8px;
    border: none;
    background: #101b1c;
    color: #fff;
    font-size: 18px;
    cursor: pointer;
  }

  .admin-sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999;
  }
}
@media(max-width:768px) and (prefers-reduced-motion:no-preference) {
  .admin-sidebar--open { animation: enter-drawer .22s ease-out; }
  @keyframes enter-drawer { from { transform: translateX(-100%); } }
}
</style>
