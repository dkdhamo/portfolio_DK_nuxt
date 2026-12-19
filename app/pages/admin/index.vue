<template>
  <div>
    <header class="studio">
      <p>Portfolio overview</p>
      <h1>Welcome back, {{ user?.name || user?.login }}</h1>
      <NuxtLink to="/admin/home">Edit homepage →</NuxtLink>
      <NuxtLink to="/" target="_blank">View portfolio ↗</NuxtLink>
    </header>
    <div class="row">
      <div class="col-md-6 col-xl-3" v-for="card in cards" :key="card.label">
        <NuxtLink :to="card.link" class="admin-dash-card">
          <i :class="`fa ${card.icon} admin-dash-icon`"></i>
          <div>
            <div class="admin-dash-label">{{ card.label }}</div>
            <div class="admin-dash-count">{{ card.count }}</div>
          </div>
        </NuxtLink>
      </div>
    </div>
    <section class="admin-card">
      <h2>Publishing</h2>
      <p>Manage your role, portrait and introduction in Personal Info. Edit the homepage sections and restore earlier versions in Homepage.</p>
      <NuxtLink to="/admin/personal" class="admin-btn admin-btn-primary">Edit profile</NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Admin Dashboard – DK Portfolio' })

const { user } = useUserSession()

const [{ data: skillsData }, { data: expData }, { data: projectsData }, { data: contactsData }] = await Promise.all([
  useFetch('/api/content/skills'),
  useFetch('/api/content/experience'),
  useFetch('/api/admin/projects'),
  useFetch('/api/admin/contacts'),
])

const cards = computed(() => [
  { label: 'Skills', count: (skillsData.value as any[])?.length ?? 0, icon: 'fa-pie-chart', link: '/admin/skills' },
  { label: 'Experience', count: (expData.value as any[])?.length ?? 0, icon: 'fa-briefcase', link: '/admin/experience' },
  { label: 'Projects', count: (projectsData.value as any[])?.length ?? 0, icon: 'fa-folder', link: '/admin/projects' },
  { label: 'Messages', count: (contactsData.value as any[])?.length ?? 0, icon: 'fa-envelope', link: '/admin/contacts' },
])
</script>

<style scoped>
.studio { padding: clamp(22px,4vw,48px); margin-bottom: 24px; border-radius: 14px; background: radial-gradient(circle at 96% 5%, #315753, transparent 55%), #122222; color: white; }
.studio p { color: #ffb381; font-size: .86rem; }
.studio h1 { font-size: clamp(1.6rem,3vw,2.3rem); margin-bottom: 24px; }
.studio a { display: inline-block; font-size: .95rem; color: white; padding: 12px 0; }
.studio a:first-of-type { padding: 12px 18px; background: #ff994e; color: #121717; border-radius: 6px; margin-right: 22px; }
h2 { font-size: 1.2rem; }
.admin-card p { font-size: 1rem; color: #455; }

.admin-dash-card {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #fff;
  border-radius: 8px;
  padding: 20px 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
  text-decoration: none;
  color: inherit;
  transition: 0.2s;
}
.admin-dash-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.12); transform: translateY(-1px); }
.admin-dash-icon { font-size: 28px; color: #1a1a2e; }
.admin-dash-label { font-size: 12px; color: #526361; text-transform: uppercase; letter-spacing: 1px; }
.admin-dash-count { font-size: 28px; font-weight: 700; color: #1a1a2e; }
</style>
