<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  Mail,
  MessageSquareReply,
  RefreshCw,
  Paperclip,
  Clock,
  CheckCircle2,
  Send,
} from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({ middleware: ['auth'] })

interface UserContactMessage {
  id: number
  full_name: string
  email: string
  subject: string
  message: string
  attachment_path?: string | null
  attachment_name?: string | null
  status: 'unread' | 'read' | 'replied'
  admin_reply?: string | null
  created_at: string
  updated_at?: string
}

const route = useRoute()
const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const apiBase = computed(() => {
  const base = String(
    config.public.apiBase || 'https://combolojo.etsgood.com/api'
  ).replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const storageBase = computed(() => apiBase.value.replace(/\/api$/, ''))

const messages = ref<UserContactMessage[]>([])
const loading = ref(false)

const highlightedId = computed(() => {
  const refParam = Number(route.query.ref)
  return Number.isFinite(refParam) && refParam > 0 ? refParam : null
})

const fetchMyMessages = async () => {
  if (!authStore.token) return
  loading.value = true
  try {
    const res: any = await $fetch(`${apiBase.value}/my-contact-messages`, {
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        Accept: 'application/json',
      },
    })
    const list = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res)
        ? res
        : []
    messages.value = list
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Could not load your messages.')
  } finally {
    loading.value = false
  }
}

const formatDate = (iso?: string) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getAttachmentUrl = (item: UserContactMessage) => {
  if (!item.attachment_path) return ''
  if (/^https?:\/\//i.test(item.attachment_path)) return item.attachment_path
  return `${storageBase.value}/storage/${item.attachment_path.replace(/^\/+/, '')}`
}

onMounted(() => {
  authStore.init()
  fetchMyMessages()
})
</script>

<template>
  <main class="min-h-screen bg-slate-50 px-4 pb-16 pt-28 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-4xl space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
            Support &amp; Inquiries
          </p>
          <h1 class="mt-1 text-3xl font-black tracking-tight text-slate-900">
            My Messages &amp; Replies
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Track your inquiries and view replies from the CombolojoSPORT support team.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="loading"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            @click="fetchMyMessages"
          >
            <RefreshCw :size="14" :class="{ 'animate-spin': loading }" />
            Refresh
          </button>
          <NuxtLink
            to="/contact"
            class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <Send :size="14" />
            New Message
          </NuxtLink>
        </div>
      </div>

      <div v-if="loading && messages.length === 0" class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Loading your messages...
      </div>

      <div v-else-if="messages.length === 0" class="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
        <Mail :size="36" class="mx-auto text-slate-300" />
        <h2 class="mt-3 text-base font-bold text-slate-800">No messages yet</h2>
        <p class="mt-1 text-xs text-slate-500">
          Any questions or feedback you send from Contact Us will appear here along with admin replies.
        </p>
      </div>

      <div v-else class="space-y-4">
        <article
          v-for="item in messages"
          :key="item.id"
          class="overflow-hidden rounded-2xl border bg-white p-6 shadow-sm transition"
          :class="
            highlightedId === item.id
              ? 'border-emerald-400 ring-2 ring-emerald-500/20'
              : 'border-slate-200'
          "
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-lg font-black text-slate-900">{{ item.subject }}</h2>
              <p class="mt-0.5 text-xs text-slate-400">
                Sent on {{ formatDate(item.created_at) }}
              </p>
            </div>

            <span
              class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold capitalize"
              :class="
                item.status === 'replied'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              "
            >
              <CheckCircle2 v-if="item.status === 'replied'" :size="13" />
              <Clock v-else :size="13" />
              {{ item.status === 'replied' ? 'Replied' : 'Received' }}
            </span>
          </div>

          <p class="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {{ item.message }}
          </p>

          <a
            v-if="item.attachment_path"
            :href="getAttachmentUrl(item)"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            <Paperclip :size="13" class="text-emerald-600" />
            <span>{{ item.attachment_name || 'Attachment' }}</span>
          </a>

          <!-- Admin Reply -->
          <div
            v-if="item.admin_reply"
            class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4"
          >
            <div class="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-700">
              <MessageSquareReply :size="14" />
              <span>Admin Reply</span>
            </div>
            <p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {{ item.admin_reply }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </main>
</template>
