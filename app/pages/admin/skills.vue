<template>
  <section>
    <h1 class="admin-title">Skills</h1>
    <p>Skills appear on the About page in these groups. Drag them, or use the arrows, to change the order.</p>
    <AdminEntryList kind="skills" noun="skill" title-key="name" :fields="fields" :group-of="row => row.category || 'Other'" movable-groups />
    <NuxtLink to="/about" target="_blank">View the About page ↗</NuxtLink>
  </section>
</template>
<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Skills · DK Studio' })
const fields = [
  { key: 'name', label: 'Skill', max: 100 },
  { key: 'category', label: 'Group', hint: 'pick one or type a new name', max: 100, suggest: true, value: 'Backend' },
]
</script>
