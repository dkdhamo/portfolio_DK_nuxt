<template>
  <section>
    <h1 class="admin-title">Activity</h1>
    <div class="admin-card">
      <p>Recent successful editing requests. Times are in UTC. Message bodies and uploaded files stay out of this log.</p>
      <button class="admin-btn admin-btn-secondary" @click="refresh()">Refresh</button>
      <p v-if="error" role="alert">Activity is unavailable.</p>
      <p v-else-if="!data?.length">No changes recorded yet.</p>
      <div v-else class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Time</th><th>Editor</th><th>Action</th><th>Resource</th></tr></thead>
          <tbody><tr v-for="row in data" :key="row.id">
            <td>{{ new Date(row.created).toISOString().slice(0,19).replace('T',' ') }}</td>
            <td>{{ row.actor }}</td><td>{{ row.action }}</td><td>{{ row.target }}</td>
          </tr></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
definePageMeta({layout:'admin'})
useHead({title:'Activity · DK Studio'})
const { data,error,refresh } = await useFetch('/api/admin/activity')
</script>
