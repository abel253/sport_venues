<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

type FieldType = 'text' | 'number' | 'dropdown' | 'date' | 'file' | 'document'

interface VerificationRequirement {
  id: number
  label: string
  field_key: string
  field_type: FieldType
  description?: string | null
  is_required: boolean
  is_active: boolean
  options?: string[] | null
  accepted_formats?: string | null
  max_file_size_mb?: number | null
  sort_order?: number
}

interface VerificationDocument {
  id: number
  requirement_id: number
  field_key: string
  original_name: string
  mime_type?: string | null
  file_size?: number | null
}

interface VerificationReview {
  id: number
  action: 'approve' | 'reject' | 'request_changes'
  feedback?: string | null
  admin_name?: string
  created_at: string
}

interface PartnerSubmission {
  id: number
  user_id: number
  partner?: {
    id: number
    name: string
    email: string
    phone?: string
    phone_number?: string
  }
  status: 'pending' | 'approved' | 'rejected' | 'changes_requested'
  submitted_data: Record<string, any>
  documents: VerificationDocument[]
  reviews?: VerificationReview[]
  admin_feedback?: string | null
  submitted_at?: string
  created_at: string
}

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const authHeaders = () => ({
  Accept: 'application/json',
  ...(authStore.token ? { Authorization: `Bearer ${authStore.token}` } : {}),
})

const activeTab = ref<'settings' | 'submissions'>('settings')

/* ═══════════════════════════════════════════
   REQUIREMENTS MANAGEMENT STATE
═══════════════════════════════════════════ */
const requirements = ref<VerificationRequirement[]>([])
const loadingRequirements = ref(false)
const savingRequirement = ref(false)
const showFieldModal = ref(false)
const showPreviewModal = ref(false)
const editingId = ref<number | null>(null)

const fieldForm = reactive({
  label: '',
  field_key: '',
  field_type: 'text' as FieldType,
  description: '',
  is_required: true,
  is_active: true,
  optionsText: '',
  accepted_formats: 'pdf,jpg,jpeg,png',
  max_file_size_mb: 5,
  sort_order: 1,
})

const fieldTypeLabels: Record<FieldType, string> = {
  text: 'Text Input',
  number: 'Number Input',
  dropdown: 'Dropdown Select',
  date: 'Date Picker',
  file: 'File Upload',
  document: 'Document Upload',
}

const presetTemplates: Array<{
  label: string
  field_type: FieldType
  description: string
  is_required: boolean
  options?: string[]
  accepted_formats?: string
  max_file_size_mb?: number
}> = [
  { label: 'Legal Business Name', field_type: 'text', description: 'Registered legal name of your sports venue or company.', is_required: true },
  { label: 'Business License Number', field_type: 'text', description: 'Official trade or business license number.', is_required: true },
  { label: 'Business License Document', field_type: 'document', description: 'Upload a clear scan or photo of your valid business license.', is_required: true, accepted_formats: 'pdf,jpg,jpeg,png', max_file_size_mb: 5 },
  { label: 'Business Registration Number', field_type: 'text', description: 'Commercial registration certificate number.', is_required: false },
  { label: 'TIN Number', field_type: 'number', description: 'Tax Identification Number (TIN).', is_required: true },
  { label: 'Identity Document Type', field_type: 'dropdown', description: 'Select the government-issued ID you are providing.', is_required: true, options: ['National ID (Fayda)', 'Passport', 'Driver License', 'Kebele ID'] },
  { label: 'Identity Document Number', field_type: 'text', description: 'Enter the ID number shown on your identity document.', is_required: true },
  { label: 'Identity Document Upload', field_type: 'document', description: 'Upload front/back or bio page of your selected identity document.', is_required: true, accepted_formats: 'pdf,jpg,jpeg,png', max_file_size_mb: 5 },
  { label: 'Business Address', field_type: 'text', description: 'Full physical street address, sub-city, and city.', is_required: true },
]

const slugifyKey = (label: string) =>
  label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

const activePreviewRequirements = computed(() =>
  requirements.value.filter((r) => r.is_active).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
)

const isFileType = (type: FieldType) => type === 'file' || type === 'document'

const loadRequirements = async () => {
  loadingRequirements.value = true
  try {
    const res: any = await $fetch(`${apiBase.value}/admin/verification-requirements`, {
      headers: authHeaders(),
    })
    const list = res?.data ?? res?.requirements ?? res ?? []
    requirements.value = Array.isArray(list) ? list : []
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to load verification requirements.')
  } finally {
    loadingRequirements.value = false
  }
}

const openCreateModal = () => {
  editingId.value = null
  fieldForm.label = ''
  fieldForm.field_key = ''
  fieldForm.field_type = 'text'
  fieldForm.description = ''
  fieldForm.is_required = true
  fieldForm.is_active = true
  fieldForm.optionsText = ''
  fieldForm.accepted_formats = 'pdf,jpg,jpeg,png'
  fieldForm.max_file_size_mb = 5
  fieldForm.sort_order = requirements.value.length + 1
  showFieldModal.value = true
}

const openEditModal = (req: VerificationRequirement) => {
  editingId.value = req.id
  fieldForm.label = req.label
  fieldForm.field_key = req.field_key
  fieldForm.field_type = req.field_type
  fieldForm.description = req.description || ''
  fieldForm.is_required = Boolean(req.is_required)
  fieldForm.is_active = Boolean(req.is_active)
  fieldForm.optionsText = Array.isArray(req.options) ? req.options.join(', ') : ''
  fieldForm.accepted_formats = req.accepted_formats || 'pdf,jpg,jpeg,png'
  fieldForm.max_file_size_mb = Number(req.max_file_size_mb || 5)
  fieldForm.sort_order = Number(req.sort_order ?? 1)
  showFieldModal.value = true
}

const saveField = async () => {
  if (!fieldForm.label.trim()) {
    smasher.error('Field label is required.')
    return
  }

  const key = (fieldForm.field_key.trim() || slugifyKey(fieldForm.label)).slice(0, 64)
  if (!key) {
    smasher.error('Field key is required.')
    return
  }

  const options =
    fieldForm.field_type === 'dropdown'
      ? fieldForm.optionsText.split(',').map((o) => o.trim()).filter(Boolean)
      : null

  if (fieldForm.field_type === 'dropdown' && (!options || options.length === 0)) {
    smasher.error('Please enter at least one dropdown option (comma-separated).')
    return
  }

  savingRequirement.value = true
  try {
    const payload = {
      label: fieldForm.label.trim(),
      field_key: key,
      field_type: fieldForm.field_type,
      description: fieldForm.description.trim() || null,
      is_required: fieldForm.is_required,
      is_active: fieldForm.is_active,
      options,
      accepted_formats: isFileType(fieldForm.field_type) ? fieldForm.accepted_formats.trim() || 'pdf,jpg,jpeg,png' : null,
      max_file_size_mb: isFileType(fieldForm.field_type) ? Number(fieldForm.max_file_size_mb || 5) : null,
      sort_order: Number(fieldForm.sort_order || 1),
    }

    if (editingId.value) {
      await $fetch(`${apiBase.value}/admin/verification-requirements/${editingId.value}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: payload,
      })
      smasher.success('Verification requirement updated.')
    } else {
      await $fetch(`${apiBase.value}/admin/verification-requirements`, {
        method: 'POST',
        headers: authHeaders(),
        body: payload,
      })
      smasher.success('Verification requirement added.')
    }

    showFieldModal.value = false
    await loadRequirements()
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to save verification requirement.')
  } finally {
    savingRequirement.value = false
  }
}

const addPreset = async (preset: (typeof presetTemplates)[number]) => {
  const key = slugifyKey(preset.label)
  if (requirements.value.some((r) => r.field_key === key)) {
    smasher.info(`"${preset.label}" is already configured.`)
    return
  }

  try {
    await $fetch(`${apiBase.value}/admin/verification-requirements`, {
      method: 'POST',
      headers: authHeaders(),
      body: {
        label: preset.label,
        field_key: key,
        field_type: preset.field_type,
        description: preset.description,
        is_required: preset.is_required,
        is_active: true,
        options: preset.options ?? null,
        accepted_formats: preset.accepted_formats ?? null,
        max_file_size_mb: preset.max_file_size_mb ?? null,
        sort_order: requirements.value.length + 1,
      },
    })
    smasher.success(`Added "${preset.label}".`)
    await loadRequirements()
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to add preset requirement.')
  }
}

const toggleRequirementActive = async (req: VerificationRequirement) => {
  try {
    await $fetch(`${apiBase.value}/admin/verification-requirements/${req.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: { is_active: !req.is_active },
    })
    req.is_active = !req.is_active
    smasher.success(`${req.label} is now ${req.is_active ? 'active' : 'inactive'}.`)
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to toggle requirement status.')
  }
}

const deleteRequirement = async (req: VerificationRequirement) => {
  if (!confirm(`Delete "${req.label}"? Previously submitted partner records will still be preserved.`)) {
    return
  }
  try {
    await $fetch(`${apiBase.value}/admin/verification-requirements/${req.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    smasher.success('Requirement deleted.')
    await loadRequirements()
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to delete requirement.')
  }
}

/* ═══════════════════════════════════════════
   PARTNER SUBMISSIONS & ADMIN REVIEW
═══════════════════════════════════════════ */
const submissions = ref<PartnerSubmission[]>([])
const loadingSubmissions = ref(false)
const submissionFilter = ref<string>('all')
const selectedSubmission = ref<PartnerSubmission | null>(null)
const reviewAction = ref<'approve' | 'reject' | 'request_changes'>('approve')
const reviewFeedback = ref('')
const submittingReview = ref(false)

const filteredSubmissions = computed(() => {
  if (submissionFilter.value === 'all') return submissions.value
  return submissions.value.filter((s) => s.status === submissionFilter.value)
})

const pendingSubmissionsCount = computed(
  () => submissions.value.filter((s) => s.status === 'pending').length
)

const loadSubmissions = async () => {
  loadingSubmissions.value = true
  try {
    const res: any = await $fetch(`${apiBase.value}/admin/partner-verifications`, {
      headers: authHeaders(),
    })
    const list = res?.data ?? res?.submissions ?? res ?? []
    submissions.value = Array.isArray(list) ? list : []
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to load partner verification submissions.')
  } finally {
    loadingSubmissions.value = false
  }
}

const openSubmissionReview = (sub: PartnerSubmission) => {
  selectedSubmission.value = sub
  reviewAction.value = 'approve'
  reviewFeedback.value = ''
}

const submitReview = async () => {
  if (!selectedSubmission.value) return
  if (reviewAction.value !== 'approve' && !reviewFeedback.value.trim()) {
    smasher.error('Please provide an explanation or feedback for the Partner.')
    return
  }

  submittingReview.value = true
  try {
    await $fetch(`${apiBase.value}/admin/partner-verifications/${selectedSubmission.value.id}/review`, {
      method: 'POST',
      headers: authHeaders(),
      body: {
        action: reviewAction.value,
        feedback: reviewFeedback.value.trim() || null,
      },
    })
    smasher.success('Partner verification review saved.')
    selectedSubmission.value = null
    await loadSubmissions()
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to submit review.')
  } finally {
    submittingReview.value = false
  }
}

const downloadPrivateDocument = async (doc: VerificationDocument) => {
  try {
    const blob = await $fetch<Blob>(`${apiBase.value}/admin/partner-verifications/documents/${doc.id}`, {
      headers: authHeaders(),
      responseType: 'blob',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.target = '_blank'
    a.download = doc.original_name || `document-${doc.id}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Unable to open document.')
  }
}

const statusBadgeClass = (status: string) => {
  if (status === 'approved') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (status === 'rejected') return 'bg-rose-100 text-rose-700 border-rose-200'
  if (status === 'changes_requested') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-sky-100 text-sky-700 border-sky-200'
}

onMounted(() => {
  loadRequirements()
  loadSubmissions()
})
</script>

<template>
  <div class="min-h-full bg-slate-50/70 p-4 sm:p-6 lg:p-8">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Header -->
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p class="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">
            Admin Compliance &amp; Onboarding
          </p>
          <h1 class="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Partner Verification Settings
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Configure required security/legal fields for Venue Partners and review submitted applications.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="activeTab === 'settings'"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-emerald-700"
            @click="showPreviewModal = true"
          >
            <Icon name="lucide:eye" class="h-4 w-4" />
            Preview Partner Form
          </button>

          <button
            v-if="activeTab === 'settings'"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-sm hover:bg-emerald-500"
            @click="openCreateModal"
          >
            <Icon name="lucide:plus" class="h-4 w-4" />
            Add Verification Field
          </button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          class="rounded-xl px-4 py-2.5 text-xs font-black transition"
          :class="activeTab === 'settings' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
          @click="activeTab = 'settings'"
        >
          Verification Requirements ({{ requirements.length }})
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition"
          :class="activeTab === 'submissions' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
          @click="activeTab = 'submissions'"
        >
          <span>Partner Submissions</span>
          <span
            v-if="pendingSubmissionsCount > 0"
            class="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950"
          >
            {{ pendingSubmissionsCount }}
          </span>
        </button>
      </div>

      <!-- ═══════════════════════════════════════════
           TAB 1: REQUIREMENTS BUILDER
      ═══════════════════════════════════════════ -->
      <div v-if="activeTab === 'settings'" class="space-y-6">
        <!-- Quick-Add Presets -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 class="text-sm font-black text-slate-900">Quick-Add Common Verification Fields</h2>
              <p class="text-xs text-slate-500">Click any example requirement below to add it to your active partner form, or create custom fields.</p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="preset in presetTemplates"
              :key="preset.label"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              @click="addPreset(preset)"
            >
              <span>+</span>
              <span>{{ preset.label }}</span>
            </button>
          </div>
        </div>

        <!-- Configured Fields Table -->
        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div v-if="loadingRequirements" class="p-10 text-center text-sm text-slate-500">
            Loading verification requirements...
          </div>

          <div v-else-if="requirements.length === 0" class="p-12 text-center space-y-3">
            <div class="text-3xl">🛡️</div>
            <h3 class="text-base font-black text-slate-900">No verification fields configured yet</h3>
            <p class="text-xs text-slate-500 max-w-md mx-auto">
              Add verification fields above or use the Quick-Add templates to define what Venue Partners must submit before approval.
            </p>
          </div>

          <div v-else class="overflow-x-auto">
            <table class="min-w-[900px] w-full">
              <thead class="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5">Field Label &amp; Description</th>
                  <th class="px-5 py-3.5">Type</th>
                  <th class="px-5 py-3.5">Requirement</th>
                  <th class="px-5 py-3.5">Constraints</th>
                  <th class="px-5 py-3.5">Status</th>
                  <th class="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-sm">
                <tr v-for="req in requirements" :key="req.id" class="hover:bg-slate-50/70">
                  <td class="px-5 py-4">
                    <p class="font-bold text-slate-900">{{ req.label }}</p>
                    <p v-if="req.description" class="mt-0.5 text-xs text-slate-500">{{ req.description }}</p>
                    <p class="mt-1 font-mono text-[10px] text-slate-400">key: {{ req.field_key }}</p>
                  </td>
                  <td class="px-5 py-4">
                    <span class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      {{ fieldTypeLabels[req.field_type] || req.field_type }}
                    </span>
                  </td>
                  <td class="px-5 py-4">
                    <span
                      class="rounded-lg px-2.5 py-1 text-xs font-bold"
                      :class="req.is_required ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'"
                    >
                      {{ req.is_required ? 'Required' : 'Optional' }}
                    </span>
                  </td>
                  <td class="px-5 py-4 text-xs text-slate-600">
                    <template v-if="isFileType(req.field_type)">
                      <span>{{ req.accepted_formats || 'pdf,jpg,png' }} · max {{ req.max_file_size_mb || 5 }}MB</span>
                    </template>
                    <template v-else-if="req.field_type === 'dropdown'">
                      <span>{{ (req.options || []).join(', ') }}</span>
                    </template>
                    <span v-else class="text-slate-400">—</span>
                  </td>
                  <td class="px-5 py-4">
                    <button
                      type="button"
                      class="rounded-full px-3 py-1 text-xs font-bold transition"
                      :class="req.is_active ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'"
                      @click="toggleRequirementActive(req)"
                    >
                      {{ req.is_active ? 'Active' : 'Inactive' }}
                    </button>
                  </td>
                  <td class="px-5 py-4 text-right space-x-2">
                    <button
                      type="button"
                      class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      @click="openEditModal(req)"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                      @click="deleteRequirement(req)"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════
           TAB 2: PARTNER SUBMISSIONS & REVIEW
      ═══════════════════════════════════════════ -->
      <div v-else class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="statusOpt in ['all', 'pending', 'changes_requested', 'approved', 'rejected']"
              :key="statusOpt"
              type="button"
              class="rounded-xl border px-3.5 py-2 text-xs font-bold capitalize transition"
              :class="submissionFilter === statusOpt ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
              @click="submissionFilter = statusOpt"
            >
              {{ statusOpt.replace('_', ' ') }}
            </button>
          </div>

          <button
            type="button"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            @click="loadSubmissions"
          >
            Refresh
          </button>
        </div>

        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div v-if="loadingSubmissions" class="p-10 text-center text-sm text-slate-500">
            Loading partner submissions...
          </div>

          <div v-else-if="filteredSubmissions.length === 0" class="p-12 text-center text-sm text-slate-500">
            No partner verification submissions match the selected filter.
          </div>

          <div v-else class="overflow-x-auto">
            <table class="min-w-[850px] w-full text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5">Partner</th>
                  <th class="px-5 py-3.5">Submitted Fields</th>
                  <th class="px-5 py-3.5">Documents</th>
                  <th class="px-5 py-3.5">Status</th>
                  <th class="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="sub in filteredSubmissions" :key="sub.id" class="hover:bg-slate-50/70">
                  <td class="px-5 py-4">
                    <p class="font-bold text-slate-900">{{ sub.partner?.name || `Partner #${sub.user_id}` }}</p>
                    <p class="text-xs text-slate-500">{{ sub.partner?.email }}</p>
                    <p v-if="sub.partner?.phone_number || sub.partner?.phone" class="text-xs text-slate-400">
                      {{ sub.partner?.phone_number || sub.partner?.phone }}
                    </p>
                  </td>
                  <td class="px-5 py-4 text-xs text-slate-600">
                    {{ Object.keys(sub.submitted_data || {}).length }} fields submitted
                  </td>
                  <td class="px-5 py-4 text-xs text-slate-600">
                    {{ (sub.documents || []).length }} files
                  </td>
                  <td class="px-5 py-4">
                    <span class="inline-flex rounded-full border px-2.5 py-1 text-xs font-bold capitalize" :class="statusBadgeClass(sub.status)">
                      {{ sub.status.replace('_', ' ') }}
                    </span>
                  </td>
                  <td class="px-5 py-4 text-right">
                    <button
                      type="button"
                      class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      @click="openSubmissionReview(sub)"
                    >
                      Inspect &amp; Review
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════
           ADD / EDIT FIELD MODAL
      ═══════════════════════════════════════════ -->
      <div
        v-if="showFieldModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        @click.self="showFieldModal = false"
      >
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-lg font-black text-slate-900">
              {{ editingId ? 'Edit Verification Field' : 'Add Verification Field' }}
            </h3>
            <button type="button" class="text-slate-400 hover:text-slate-700 text-xl font-bold" @click="showFieldModal = false">×</button>
          </div>

          <div class="space-y-4">
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">Field Label *</label>
              <input
                v-model="fieldForm.label"
                type="text"
                placeholder="e.g. Legal Business Name"
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                @input="!editingId && (fieldForm.field_key = slugifyKey(fieldForm.label))"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Field Type *</label>
                <select
                  v-model="fieldForm.field_type"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-500"
                >
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="dropdown">Dropdown</option>
                  <option value="date">Date</option>
                  <option value="file">File Upload</option>
                  <option value="document">Document Upload</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Field Key *</label>
                <input
                  v-model="fieldForm.field_key"
                  type="text"
                  placeholder="legal_business_name"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">Description / Helper Text</label>
              <textarea
                v-model="fieldForm.description"
                rows="2"
                placeholder="Instructions shown to the Partner under this field..."
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div v-if="fieldForm.field_type === 'dropdown'">
              <label class="mb-1 block text-xs font-bold text-slate-700">Dropdown Options (comma-separated) *</label>
              <input
                v-model="fieldForm.optionsText"
                type="text"
                placeholder="National ID, Passport, Driver License"
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div v-if="isFileType(fieldForm.field_type)" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Accepted File Formats</label>
                <input
                  v-model="fieldForm.accepted_formats"
                  type="text"
                  placeholder="pdf,jpg,jpeg,png"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Max File Size (MB)</label>
                <input
                  v-model.number="fieldForm.max_file_size_mb"
                  type="number"
                  min="1"
                  max="20"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-6 pt-1">
              <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <input v-model="fieldForm.is_required" type="checkbox" class="h-4 w-4 rounded text-emerald-600" />
                Required Field
              </label>

              <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <input v-model="fieldForm.is_active" type="checkbox" class="h-4 w-4 rounded text-emerald-600" />
                Active (visible to Partners)
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              class="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              @click="showFieldModal = false"
            >
              Cancel
            </button>
            <button
              type="button"
              :disabled="savingRequirement"
              class="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50"
              @click="saveField"
            >
              {{ savingRequirement ? 'Saving...' : 'Save Requirement' }}
            </button>
          </div>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════
           LIVE PARTNER FORM PREVIEW MODAL
      ═══════════════════════════════════════════ -->
      <div
        v-if="showPreviewModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        @click.self="showPreviewModal = false"
      >
        <div class="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p class="text-[11px] font-black uppercase tracking-wider text-emerald-600">Preview Mode</p>
              <h3 class="text-lg font-black text-slate-900">Partner Verification Form Preview</h3>
            </div>
            <button type="button" class="text-slate-400 hover:text-slate-700 text-xl font-bold" @click="showPreviewModal = false">×</button>
          </div>

          <div v-if="activePreviewRequirements.length === 0" class="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No active verification fields to preview. Activate or add a field first.
          </div>

          <div v-else class="space-y-4">
            <div v-for="req in activePreviewRequirements" :key="req.id" class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-800">
                {{ req.label }}
                <span v-if="req.is_required" class="text-rose-500">*</span>
                <span v-else class="text-slate-400 font-normal">(Optional)</span>
              </label>
              <p v-if="req.description" class="text-[11px] text-slate-500">{{ req.description }}</p>

              <select
                v-if="req.field_type === 'dropdown'"
                disabled
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              >
                <option>Select {{ req.label }}...</option>
                <option v-for="opt in req.options || []" :key="opt">{{ opt }}</option>
              </select>

              <div
                v-else-if="isFileType(req.field_type)"
                class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500"
              >
                Upload {{ req.accepted_formats || 'pdf,jpg,png' }} (Max {{ req.max_file_size_mb || 5 }}MB)
              </div>

              <input
                v-else
                :type="req.field_type === 'number' ? 'number' : req.field_type === 'date' ? 'date' : 'text'"
                disabled
                :placeholder="`Enter ${req.label}`"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════
           INSPECT & REVIEW PARTNER MODAL
      ═══════════════════════════════════════════ -->
      <div
        v-if="selectedSubmission"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        @click.self="selectedSubmission = null"
      >
        <div class="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-lg font-black text-slate-900">
                {{ selectedSubmission.partner?.name || 'Partner Verification' }}
              </h3>
              <p class="text-xs text-slate-500">{{ selectedSubmission.partner?.email }}</p>
            </div>
            <button type="button" class="text-slate-400 hover:text-slate-700 text-xl font-bold" @click="selectedSubmission = null">×</button>
          </div>

          <!-- Submitted Field Values -->
          <div class="space-y-3">
            <h4 class="text-xs font-black uppercase tracking-wider text-slate-400">Submitted Information</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                v-for="(val, key) in selectedSubmission.submitted_data || {}"
                :key="String(key)"
                class="rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <p class="text-[11px] font-bold uppercase text-slate-400">{{ String(key).replace(/_/g, ' ') }}</p>
                <p class="mt-1 text-sm font-semibold text-slate-900 break-words">{{ val || '—' }}</p>
              </div>
            </div>
          </div>

          <!-- Uploaded Documents -->
          <div class="space-y-2.5">
            <h4 class="text-xs font-black uppercase tracking-wider text-slate-400">Uploaded Documents</h4>
            <div v-if="(selectedSubmission.documents || []).length === 0" class="text-xs text-slate-500">
              No documents attached.
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="doc in selectedSubmission.documents"
                :key="doc.id"
                class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5"
              >
                <div>
                  <p class="text-xs font-bold text-slate-800">{{ doc.original_name }}</p>
                  <p class="text-[10px] text-slate-400">{{ doc.field_key }}</p>
                </div>
                <button
                  type="button"
                  class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
                  @click="downloadPrivateDocument(doc)"
                >
                  View / Download
                </button>
              </div>
            </div>
          </div>

          <!-- Review Decision -->
          <div class="space-y-3 border-t border-slate-100 pt-4">
            <h4 class="text-xs font-black uppercase tracking-wider text-slate-400">Admin Decision</h4>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                class="rounded-xl border px-3 py-2.5 text-xs font-black transition"
                :class="reviewAction === 'approve' ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-700'"
                @click="reviewAction = 'approve'"
              >
                Approve
              </button>
              <button
                type="button"
                class="rounded-xl border px-3 py-2.5 text-xs font-black transition"
                :class="reviewAction === 'request_changes' ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-200 bg-white text-slate-700'"
                @click="reviewAction = 'request_changes'"
              >
                Request Info
              </button>
              <button
                type="button"
                class="rounded-xl border px-3 py-2.5 text-xs font-black transition"
                :class="reviewAction === 'reject' ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-200 bg-white text-slate-700'"
                @click="reviewAction = 'reject'"
              >
                Reject
              </button>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">
                Explanation / Feedback {{ reviewAction === 'approve' ? '(Optional)' : '(Required)' }}
              </label>
              <textarea
                v-model="reviewFeedback"
                rows="3"
                placeholder="Explain the approval, required corrections, or rejection reason..."
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
                @click="selectedSubmission = null"
              >
                Close
              </button>
              <button
                type="button"
                :disabled="submittingReview"
                class="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50"
                @click="submitReview"
              >
                {{ submittingReview ? 'Submitting...' : 'Submit Decision' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
