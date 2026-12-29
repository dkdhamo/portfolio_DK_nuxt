<template>
  <section>
    <h1 class="admin-title">Activity</h1>
    <div class="admin-card">
      <p>The last 80 changes. The text of messages and uploaded files stay out of this list.</p>
      <button type="button" class="admin-btn admin-btn-secondary" :disabled="status === 'pending'" @click="refresh()">{{ status === 'pending' ? 'Loading…' : 'Refresh' }}</button>
      <p v-if="error" class="admin-alert-error" role="alert">The list could not be loaded. Check that you are signed in.</p>
      <p v-else-if="!data?.length">No changes recorded yet.</p>
      <div v-else class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Time</th><th>Change</th><th>Editor</th></tr></thead>
          <tbody><tr v-for="row in data" :key="row.id">
            <td>{{ atHome(row.created) }}</td>
            <td>{{ describeChange(row.action, row.target) }}<small>{{ row.action }} {{ row.target }}</small></td><td>{{ row.actor }}</td>
          </tr></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { atHome } from '#shared/time'
import { describeChange } from '#shared/activity'
definePageMeta({layout:'admin'})
useHead({title:'Activity · DK Studio'})
const { data, error, refresh, status } = await useFetch('/api/admin/activity')
</script>
<style scoped>
.admin-table-wrap { margin-top: 14px; }
</style>
