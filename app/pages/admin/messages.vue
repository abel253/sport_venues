<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  Mail,
  Search,
  RefreshCw,
  Paperclip,
  Trash2,
  Send,
  X,
  Download,
  CheckCircle2,
  Clock,
  MessageSquareReply,
  Inbox,
} from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({ layout: 'admin' })

interface ContactMessage {
  id: number
  full_name: string
  email: string
  subject: string
  message: string
  attachment_path?: string | null
  attachment_name?: string | null
  attachment_mime?: string | null
  attachment_size?: number | null
  status: 'unread' | 'read' | 'replied'
  admin_reply?: string | null
  created_at: string
}

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()
const unreadMessagesCount = useState<number>('admin-unread-messages', () => 0)

const apiBase = computed(() => {
  const base = String(
    config.public.apiBase || 'https://combolojo.etsgood.com/api'
  ).replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const storageBase = computed(() => apiBase.value.replace(/\/api$/, ''))

const getToken = () => {
  if (authStore.token) return authStore.token
  if (import.meta.client) return localStorage.getItem('auth_token') || ''
  return ''
}

const messages = ref<ContactMessage[]>([])
const loading = ref(false)
const searchQuery = ref('')
const statusFilter = ref<'all' | 'unread' | 'read' | 'replied'>('all')
const selectedMessage = ref<ContactMessage | null>(null)
const replyText = ref('')
const savingReply = ref(false)
const updatingStatus = ref(false)
const deletingId = ref<number | null>(null)

const syncUnreadBadge = () => {
  unreadMessagesCount.value = messages.value.filter(
    (m) => m.status === 'unread'
  ).length
}

const fetchMessages = async () => {
  loading.value = true
  try {
    const res: any = await $fetch(`${apiBase.value}/admin/contact-messages`, {
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: 'application/json',
      },
    })

    const list = Array.isArray(res)
      ? res
      : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
          ? res.data.data
          : []

    messages.value = list
    syncUnreadBadge()
  } catch (error: any) {
    smasher.error(
      error?.data?.message || 'Could not load contact messages.'
    )
  } finally {
    loading.value = false
  }
}

const filteredMessages = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return messages.value.filter((item) => {
    const matchesStatus =
      statusFilter.value === 'all' || item.status === statusFilter.value
    const matchesSearch =
      !q ||
      item.full_name?.toLowerCase().includes(q) ||
      item.email?.toLowerCase().includes(q) ||
      item.subject?.toLowerCase().includes(q) ||
      item.message?.toLowerCase().includes(q)
    return matchesStatus && matchesSearch
  })
})

const stats = computed(() => ({
  total: messages.value.length,
  unread: messages.value.filter((m) => m.status === 'unread').length,
  read: messages.value.filter((m) => m.status === 'read').length,
  replied: messages.value.filter((m) => m.status === 'replied').length,
}))

const formatDate = (iso: string) => {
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

const formatFileSize = (bytes?: number | null) => {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const getAttachmentUrl = (item: ContactMessage | null) => {
  if (!item?.attachment_path) return ''
  if (
    item.attachment_path.startsWith('http://') ||
    item.attachment_path.startsWith('https://')
  ) {
    return item.attachment_path
  }
  return `${storageBase.value}/storage/${item.attachment_path.replace(/^\/+/, '')}`
}

const isImageAttachment = (item: ContactMessage | null) =>
  !!item?.attachment_mime?.startsWith('image/')

const statusBadgeClass = (status: ContactMessage['status']) => {
  if (status === 'unread') {
    return 'bg-amber-100 text-amber-800 border-amber-200'
  }
  if (status === 'replied') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  }
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

const openDetail = async (item: ContactMessage) => {
  selectedMessage.value = { ...item }
  replyText.value = item.admin_reply || ''

  if (item.status === 'unread') {
    await updateStatus(item.id, 'read', true)
  }
}

const closeDetail = () => {
  selectedMessage.value = null
  replyText.value = ''
}

const updateStatus = async (
  id: number,
  nextStatus: ContactMessage['status'],
  silent = false
) => {
  updatingStatus.value = true
  try {
    const res: any = await $fetch(
      `${apiBase.value}/admin/contact-messages/${id}/status`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: { status: nextStatus },
      }
    )

    const target = messages.value.find((m) => m.id === id)
    if (target) target.status = nextStatus
    if (selectedMessage.value?.id === id) {
      selectedMessage.value.status = nextStatus
    }
    syncUnreadBadge()

    if (!silent) {
      smasher.success(res?.message || `Marked as ${nextStatus}.`)
    }
  } catch (error: any) {
    if (!silent) {
      smasher.error(error?.data?.message || 'Could not update status.')
    }
  } finally {
    updatingStatus.value = false
  }
}

const submitReply = async () => {
  if (!selectedMessage.value) return
  if (!replyText.value.trim()) {
    smasher.error('Please enter a reply note.')
    return
  }

  savingReply.value = true
  try {
    const id = selectedMessage.value.id
    const res: any = await $fetch(
      `${apiBase.value}/admin/contact-messages/${id}/reply`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: { admin_reply: replyText.value.trim() },
      }
    )

    const target = messages.value.find((m) => m.id === id)
    if (target) {
      target.admin_reply = replyText.value.trim()
      target.status = 'replied'
    }
    selectedMessage.value.admin_reply = replyText.value.trim()
    selectedMessage.value.status = 'replied'
    syncUnreadBadge()

    smasher.success(res?.message || 'Reply saved and marked as replied.')
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Could not save reply.')
  } finally {
    savingReply.value = false
  }
}

const deleteMessage = async (id: number) => {
  deletingId.value = id
  try {
    const res: any = await $fetch(
      `${apiBase.value}/admin/contact-messages/${id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          Accept: 'application/json',
        },
      }
    )

    messages.value = messages.value.filter((m) => m.id !== id)
    if (selectedMessage.value?.id === id) closeDetail()
    syncUnreadBadge()
    smasher.success(res?.message || 'Message deleted.')
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Could not delete message.')
  } finally {
    deletingId.value = null
  }
}

onMounted(() => {
  authStore.init()
  fetchMessages()
})
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Header -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div class="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <NuxtLink to="/admin" class="transition hover:text-emerald-600">
              Dashboard
            </NuxtLink>
            <span>/</span>
            <span class="text-slate-700">Contact Inbox</span>
          </div>
          <h1 class="mt-2 text-3xl font-black tracking-tight text-slate-900">
            Contact Inbox
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Review user inquiries, attachments, and reply status from the /contact page.
          </p>
        </div>

        <button
          type="button"
          :disabled="loading"
          class="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          @click="fetchMessages"
        >
          <RefreshCw :size="15" :class="{ 'animate-spin': loading }" />
          Refresh
        </button>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Total Messages</span>
            <Inbox :size="16" class="text-slate-400" />
          </div>
          <p class="mt-2 text-2xl font-black text-slate-900">{{ stats.total }}</p>
        </div>

        <div class="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <div class="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>Unread</span>
            <Clock :size="16" class="text-amber-500" />
          </div>
          <p class="mt-2 text-2xl font-black text-amber-900">{{ stats.unread }}</p>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Read</span>
            <CheckCircle2 :size="16" class="text-slate-400" />
          </div>
          <p class="mt-2 text-2xl font-black text-slate-900">{{ stats.read }}</p>
        </div>

        <div class="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <div class="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>Replied</span>
            <MessageSquareReply :size="16" class="text-emerald-500" />
          </div>
          <p class="mt-2 text-2xl font-black text-emerald-900">{{ stats.replied }}</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div class="relative flex-1 sm:max-w-sm">
          <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search sender, email, subject..."
            class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white"
          />
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="filter in (['all', 'unread', 'read', 'replied'] as const)"
            :key="filter"
            type="button"
            class="rounded-xl px-3.5 py-2 text-xs font-bold capitalize transition"
            :class="
              statusFilter === filter
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            "
            @click="statusFilter = filter"
          >
            {{ filter }}
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div v-if="loading && messages.length === 0" class="p-12 text-center text-sm text-slate-500">
          Loading messages...
        </div>

        <div v-else-if="filteredMessages.length === 0" class="p-12 text-center">
          <Mail :size="36" class="mx-auto text-slate-300" />
          <p class="mt-3 text-sm font-bold text-slate-700">No contact messages found</p>
          <p class="mt-1 text-xs text-slate-400">
            Submitted messages from /contact will appear here.
          </p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3.5">Sender</th>
                <th class="px-5 py-3.5">Subject &amp; Preview</th>
                <th class="px-5 py-3.5">Attachment</th>
                <th class="px-5 py-3.5">Status</th>
                <th class="px-5 py-3.5">Received</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="item in filteredMessages"
                :key="item.id"
                class="cursor-pointer transition hover:bg-slate-50/80"
                :class="item.status === 'unread' ? 'bg-amber-50/25' : ''"
                @click="openDetail(item)"
              >
                <td class="px-5 py-4">
                  <p class="font-bold text-slate-900">{{ item.full_name }}</p>
                  <p class="text-xs text-slate-500">{{ item.email }}</p>
                </td>
                <td class="max-w-xs px-5 py-4">
                  <p class="truncate font-semibold text-slate-800">{{ item.subject }}</p>
                  <p class="truncate text-xs text-slate-500">{{ item.message }}</p>
                </td>
                <td class="px-5 py-4">
                  <span
                    v-if="item.attachment_path"
                    class="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    <Paperclip :size="13" class="text-emerald-600" />
                    <span class="max-w-[120px] truncate">{{ item.attachment_name || 'File' }}</span>
                  </span>
                  <span v-else class="text-xs text-slate-400">—</span>
                </td>
                <td class="px-5 py-4">
                  <span
                    class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize"
                    :class="statusBadgeClass(item.status)"
                  >
                    {{ item.status }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                  {{ formatDate(item.created_at) }}
                </td>
                <td class="px-5 py-4 text-right" @click.stop>
                  <button
                    type="button"
                    :disabled="deletingId === item.id"
                    aria-label="Delete message"
                    class="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    @click="deleteMessage(item.id)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Detail Slide-Over Drawer -->
    <Teleport to="body">
      <div v-if="selectedMessage" class="fixed inset-0 z-50 flex justify-end">
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
          @click="closeDetail"
        />

        <aside class="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
          <header class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                Message #{{ selectedMessage.id }}
              </p>
              <h2 class="truncate text-lg font-black text-slate-900">
                {{ selectedMessage.subject }}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close detail"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              @click="closeDetail"
            >
              <X :size="18" />
            </button>
          </header>

          <div class="flex-1 space-y-6 overflow-y-auto px-6 py-6">
            <!-- Sender & Status -->
            <div class="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p class="text-sm font-black text-slate-900">
                  {{ selectedMessage.full_name }}
                </p>
                <a
                  :href="`mailto:${selectedMessage.email}`"
                  class="text-xs font-semibold text-emerald-600 hover:underline"
                >
                  {{ selectedMessage.email }}
                </a>
                <p class="mt-1 text-[11px] text-slate-400">
                  {{ formatDate(selectedMessage.created_at) }}
                </p>
              </div>

              <div class="flex items-center gap-1.5">
                <button
                  v-for="s in (['unread', 'read', 'replied'] as const)"
                  :key="s"
                  type="button"
                  :disabled="updatingStatus"
                  class="rounded-lg border px-2.5 py-1 text-[11px] font-bold capitalize transition"
                  :class="
                    selectedMessage.status === s
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  "
                  @click="updateStatus(selectedMessage.id, s)"
                >
                  {{ s }}
                </button>
              </div>
            </div>

            <!-- Message Body -->
            <div>
              <h3 class="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Message
              </h3>
              <div class="whitespace-pre-wrap rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700">
                {{ selectedMessage.message }}
              </div>
            </div>

            <!-- Attachment -->
            <div v-if="selectedMessage.attachment_path">
              <h3 class="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Attachment
              </h3>
              <div class="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <img
                  v-if="isImageAttachment(selectedMessage)"
                  :src="getAttachmentUrl(selectedMessage)"
                  :alt="selectedMessage.attachment_name || 'Attachment preview'"
                  class="max-h-56 w-full rounded-xl border border-slate-200 object-contain bg-white"
                />

                <div class="flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <p class="truncate text-xs font-bold text-slate-800">
                      {{ selectedMessage.attachment_name || 'Attachment' }}
                    </p>
                    <p class="text-[11px] text-slate-500">
                      {{ selectedMessage.attachment_mime || 'File' }}
                      <span v-if="selectedMessage.attachment_size">
                        · {{ formatFileSize(selectedMessage.attachment_size) }}
                      </span>
                    </p>
                  </div>

                  <a
                    :href="getAttachmentUrl(selectedMessage)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                  >
                    <Download :size="14" />
                    Open / Download
                  </a>
                </div>
              </div>
            </div>

            <!-- Reply Note -->
            <form class="space-y-3" @submit.prevent="submitReply">
              <label
                for="admin-reply-note"
                class="block text-xs font-bold uppercase tracking-wider text-slate-400"
              >
                Admin Reply / Note
              </label>
              <textarea
                id="admin-reply-note"
                v-model="replyText"
                rows="4"
                placeholder="Write a reply or internal resolution note..."
                class="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />

              <div class="flex items-center justify-between gap-3">
                <button
                  type="button"
                  :disabled="deletingId === selectedMessage.id"
                  class="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  @click="deleteMessage(selectedMessage.id)"
                >
                  <Trash2 :size="14" />
                  Delete
                </button>

                <button
                  type="submit"
                  :disabled="savingReply"
                  class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Send :size="14" />
                  {{ savingReply ? 'Saving...' : 'Save Reply & Mark Replied' }}
                </button>
              </div>
            </form>
          </div>
        </aside>
      </div>
    </Teleport>
  </div>
</template>
