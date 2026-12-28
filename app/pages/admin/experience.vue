<template>
  <section>
    <h1 class="admin-title">Experience, education and certifications</h1>
    <p>These appear on the homepage and the About page in this order. A new entry starts at the top, so the newest comes first.</p>
    <AdminEntryList kind="experience" noun="entry" title-key="title" :fields="fields"
      :detail="row => [row.company, row.year].filter(Boolean).join(' · ')" :group-of="row => row.type === 'work' ? 'Work' : 'Education and certifications'" />
    <NuxtLink to="/about" target="_blank">View the About page ↗</NuxtLink>
  </section>
</template>
<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Experience · DK Studio' })
const fields = [
  { key: 'title', label: 'Role or qualification', max: 180 },
  { key: 'company', label: 'Company or school', max: 180 },
  { key: 'year', label: 'Dates', hint: 'as you want them shown', max: 80 },
  { key: 'type', label: 'Type', type: 'choice' as const, options: { work: 'Work', education: 'Education', certification: 'Certification' }, max: 20, value: 'work' },
  { key: 'description', label: 'Description', type: 'long' as const, max: 5000 },
]
</script>
