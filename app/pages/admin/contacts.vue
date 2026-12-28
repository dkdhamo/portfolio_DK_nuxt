<template>
  <section>
    <h1 class="admin-title">Messages <span v-if="unread" class="badge">{{ unread }} new</span></h1>
    <AdminNotice :studio="studio" />
    <p v-if="error" role="alert" class="admin-alert-error">Messages could not be loaded. Reload the page and check that you are signed in.</p>
    <p v-else-if="!data?.length">No messages yet. They appear here when someone uses your contact form.</p>
    <p v-else-if="data.length === messageLimit">These are the newest {{ messageLimit }} messages. Delete some to see older ones.</p>
    <article v-for="message in data" :key="message.id" class="admin-card" :class="{ fresh: !message.isRead }">
      <header>
        <strong>{{ message.name }}</strong> <a :href="'mailto:' + message.email">{{ message.email }}</a>
        <time :datetime="new Date(message.createdAt).toISOString()">{{ atHome(message.createdAt) }}</time>
      </header>
      <h2 v-if="message.subject">{{ message.subject }}</h2>
      <p>{{ message.message }}</p>
      <a class="admin-btn admin-btn-primary" :href="reply(message)" @click="!message.isRead && mark(message)">Reply by email</a>
      <button class="admin-btn admin-btn-secondary" :disabled="studio.busy.value" @click="mark(message)">{{ message.isRead ? 'Mark as new' : 'Mark as read' }}</button>
      <button class="admin-btn admin-btn-danger" :disabled="studio.busy.value" :aria-label="'Delete message from ' + message.name" @click="remove(message)">Delete</button>
    </article>
  </section>
</template>
<script setup lang="ts">
import { atHome } from '#shared/time'
import { messageLimit } from '#shared/contact'
definePageMeta({ layout: 'admin' })
useHead({ title: 'Messages · DK Studio' })
const { data, refresh, error } = await useFetch('/api/admin/contacts')
type Message = NonNullable<typeof data.value>[number]
const studio = useStudio()
const unread = computed(() => data.value?.filter(message => !message.isRead).length ?? 0)
const reply = (message: Message) => `mailto:${message.email}?subject=${encodeURIComponent('Re: ' + (message.subject || 'Your message'))}`
async function mark(message: Message) {
  await studio.run(() => $fetch(`/api/admin/contacts/${message.id}`, { method: 'PUT', body: { read: !message.isRead } }), message.isRead ? 'Marked as new.' : 'Marked as read.')
  await refresh()
}
async function remove(message: Message) {
  if (!confirm(`Delete the message from ${message.name} for good?`)) return
  await studio.run(() => $fetch(`/api/admin/contacts/${message.id}`, { method: 'DELETE' }), 'Message deleted.')
  await refresh()
}
</script>
<style scoped>
.badge { background: #12473e; color: #fff; font-size: .875rem; padding: 4px 10px; border-radius: 8px; vertical-align: middle; letter-spacing: 0; }
header { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; }
time { margin-left: auto; color: #4d625c; font-size: .875rem; }
h2 { font-size: 1.05rem; font-weight: 650; margin: 10px 0 0; }
p { white-space: pre-wrap; margin: 8px 0 14px; max-width: 75ch; }
.fresh { background: #f1faf6; border-color: #86b8a8 !important; }
.admin-btn { margin-right: 6px; }
</style>
