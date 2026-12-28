<template>
  <div>
    <header class="studio">
      <p>DK / Portfolio studio</p>
      <h1>Your portfolio</h1>
      <NuxtLink to="/admin/home">Edit site →</NuxtLink>
      <NuxtLink to="/" target="_blank">View portfolio ↗</NuxtLink>
    </header>
    <div class="metrics">
      <div class="metric" v-for="card in cards" :key="card.label">
        <NuxtLink :to="card.link" class="admin-dash-card">
          <i :class="`fa ${card.icon} admin-dash-icon`" aria-hidden="true"></i>
          <div>
            <div class="admin-dash-label">{{ card.label }}</div>
            <div class="admin-dash-count">{{ card.count ?? '–' }} <small v-if="card.fresh">{{ card.fresh }} new</small></div>
          </div>
        </NuxtLink>
      </div>
    </div>
    <p v-if="cards.some(card => card.count === undefined)" class="admin-alert-error" role="alert">Some numbers could not be loaded. Reload the page and check that you are signed in.</p>
    <section class="admin-card">
      <h2>Manage content</h2>
      <div class="shortcuts">
        <NuxtLink v-for="link in shortcuts" :key="link.path" :to="'/admin/'+link.path">
          <strong>{{ link.name }} <span aria-hidden="true">↗</span></strong>{{ link.hint }}
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const shortcuts = [
  {path:'home', name:'Site editor', hint:'Order, visibility, headings and links'},
  {path:'personal', name:'Profile', hint:'Portrait, bio and contact details'},
  {path:'projects', name:'Projects', hint:'Case studies and 3D walkthroughs'},
  {path:'media', name:'Media', hint:'Upload and reuse images'},
  {path:'experience', name:'Experience', hint:'Work, education and certifications'},
  {path:'resume', name:'Resume', hint:'Upload a PDF or choose an earlier one'},
]
definePageMeta({ layout: 'admin' })
useHead({ title: 'Dashboard · DK Studio' })


const [{ data: skillsData }, { data: expData }, { data: projectsData }, { data: contactsData }] = await Promise.all([
  useFetch('/api/admin/entries/skills'),
  useFetch('/api/admin/entries/experience'),
  useFetch('/api/admin/projects'),
  useFetch('/api/admin/contacts'),
])

/** A missing number means that the list could not be loaded. */
const cards = computed(() => [
  { label: 'Skills', count: skillsData.value?.length, icon: 'fa-pie-chart', link: '/admin/skills' },
  { label: 'Experience', count: expData.value?.length, icon: 'fa-briefcase', link: '/admin/experience' },
  { label: 'Projects', count: projectsData.value?.length, icon: 'fa-folder', link: '/admin/projects' },
  { label: 'Messages', count: contactsData.value?.length, fresh: contactsData.value?.filter(message => !message.isRead).length, icon: 'fa-envelope', link: '/admin/contacts' },
])
</script>

<style scoped>
.studio { padding: clamp(22px,4vw,48px); margin-bottom: 24px; border-radius: 14px; background: radial-gradient(circle at 96% 5%, #315753, transparent 55%), #122222; color: white; }
.studio p { color: var(--brand); font-size: .86rem; }
.studio h1 { font-size: clamp(1.6rem,3vw,2.3rem); margin-bottom: 24px; }
.studio a { display: inline-block; font-size: .95rem; color: white; padding: 12px 0; }
.studio a:first-of-type { padding: 12px 18px; background: var(--brand); color: #121717; border-radius: 6px; margin-right: 22px; }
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
.admin-dash-count small { display: inline-block; vertical-align: middle; padding: 3px 9px; border-radius: 8px; background: #12473e; color: #fff; font-size: 13px; font-weight: 600; }
.metrics, .shortcuts { display:grid; gap:12px; grid-template-columns:repeat(2,minmax(0,1fr)); margin-bottom:20px; }
.metric .admin-dash-card { height:100%; padding:16px; margin:0; gap:10px; color:#133d36; border:1px solid #dae6e2; border-radius:14px; }
.metric .admin-dash-icon { font-size:20px; color:#286457; }
.metric .admin-dash-label { font-size:12px; letter-spacing:0; text-transform:none; }
.shortcuts { margin:16px 0 0; }
.shortcuts a { display:grid; gap:5px; padding:16px; border:1px solid #dae6e2; border-radius:12px; text-decoration:none!important; background:#f7faf9; font-size:14px; }
.shortcuts strong { display:flex; justify-content:space-between; font-size:17px; color:#133d36; }
.shortcuts a:hover { background:#e2f1eb; }
.studio a:first-of-type { margin-right:14px; }
@media(max-width:540px){ .shortcuts { grid-template-columns:1fr; } .metric .admin-dash-card { padding:12px; gap:6px; } .studio { padding:18px; } }
@media(min-width:760px){ .metrics { grid-template-columns:repeat(4,minmax(0,1fr)); } .shortcuts { grid-template-columns:repeat(3,minmax(0,1fr)); } }
</style>
