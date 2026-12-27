<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({
  layout: false,
  middleware: 'auth',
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
}

interface VerificationDocument {
  id: number
  requirement_id: number
  field_key: string
  original_name: string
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

const loading = ref(true)
const submitting = ref(false)
const requirements = ref<VerificationRequirement[]>([])
const submission = ref<any>(null)
const formValues = reactive<Record<string, any>>({})
const fileValues = reactive<Record<string, File | null>>({})
const existingDocs = ref<Record<string, VerificationDocument>>({})
const isEditingSubmission = ref(false)

const user = computed(() => authStore.user)

const status = computed(() => {
  const subStatus = String(submission.value?.status || '').trim().toLowerCase()
  const userStatus = String(user.value?.verification_status || '').trim().toLowerCase()
  return subStatus || userStatus || (submission.value ? 'pending' : 'unsubmitted')
})

const isApproved = computed(() => status.value === 'approved')
const isPending = computed(() => status.value === 'pending' && Boolean(submission.value))
const isRejectedOrChanges = computed(
  () => status.value === 'rejected' || status.value === 'changes_requested'
)

const adminFeedback = computed(
  () => submission.value?.admin_feedback || user.value?.rejection_reason || ''
)

const hasMissingNewRequirements = computed(() => {
  if (!submission.value) return false
  const submittedData = submission.value.submitted_data || {}
  return requirements.value.some((req) => {
    if (!req.is_required) return false
    if (isFileType(req.field_type)) {
      return !existingDocs.value[req.field_key]
    }
    const val = submittedData[req.field_key]
    return val === undefined || val === null || String(val).trim() === ''
  })
})

const showForm = computed(() => {
  if (isApproved.value) return false
  if (!submission.value) return true
  if (isRejectedOrChanges.value) return true
  if (hasMissingNewRequirements.value) return true
  return isEditingSubmission.value
})

const isFileType = (type: FieldType) => type === 'file' || type === 'document'

const acceptAttr = (formats?: string | null) => {
  if (!formats) return '.pdf,.jpg,.jpeg,.png'
  return formats
    .split(',')
    .map((f) => f.trim().replace(/^\./, ''))
    .filter(Boolean)
    .map((f) => `.${f}`)
    .join(',')
}

const handleFileChange = (req: VerificationRequirement, e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0] || null
  if (!file) {
    fileValues[req.field_key] = null
    return
  }

  const maxMb = Number(req.max_file_size_mb || 5)
  if (file.size > maxMb * 1024 * 1024) {
    smasher.error(`${req.label} must be smaller than ${maxMb}MB.`)
    input.value = ''
    fileValues[req.field_key] = null
    return
  }

  if (req.accepted_formats) {
    const allowed = req.accepted_formats
      .split(',')
      .map((ext) => ext.trim().toLowerCase().replace(/^\./, ''))
      .filter(Boolean)
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (allowed.length > 0 && !allowed.includes(ext)) {
      smasher.error(`${req.label} accepts only: ${allowed.join(', ')}`)
      input.value = ''
      fileValues[req.field_key] = null
      return
    }
  }

  fileValues[req.field_key] = file
}

const loadVerificationData = async () => {
  loading.value = true
  try {
    if (!authStore.user?.verification_status) {
      await authStore.fetchUser()
    }

    const [reqRes, statusRes]: any[] = await Promise.all([
      $fetch(`${apiBase.value}/partner/verification/requirements`, { headers: authHeaders() }).catch(() => null),
      $fetch(`${apiBase.value}/partner/verification/status`, { headers: authHeaders() }).catch(() => null),
    ])

    const reqList = reqRes?.data ?? reqRes?.requirements ?? reqRes ?? []
    requirements.value = Array.isArray(reqList) ? reqList.filter((r: any) => r.is_active !== false) : []

    const sub = statusRes?.submission ?? statusRes?.data?.submission ?? statusRes?.data ?? null
    submission.value = sub && sub.id ? sub : null

    const docMap: Record<string, VerificationDocument> = {}
    if (submission.value?.documents && Array.isArray(submission.value.documents)) {
      for (const doc of submission.value.documents) {
        docMap[doc.field_key] = doc
      }
    }
    existingDocs.value = docMap

    const prevData = submission.value?.submitted_data || {}
    for (const req of requirements.value) {
      if (!isFileType(req.field_type)) {
        formValues[req.field_key] = prevData[req.field_key] ?? ''
      }
    }
  } finally {
    loading.value = false
  }
}

const submitVerification = async () => {
  for (const req of requirements.value) {
    if (!req.is_required) continue
    if (isFileType(req.field_type)) {
      if (!fileValues[req.field_key] && !existingDocs.value[req.field_key]) {
        smasher.error(`Please upload ${req.label}.`)
        return
      }
    } else {
      const val = formValues[req.field_key]
      if (val === undefined || val === null || String(val).trim() === '') {
        smasher.error(`Please complete ${req.label}.`)
        return
      }
    }
  }

  submitting.value = true
  try {
    const fd = new FormData()
    for (const req of requirements.value) {
      if (isFileType(req.field_type)) {
        const f = fileValues[req.field_key]
        if (f) {
          fd.append(`files[${req.field_key}]`, f)
        }
      } else {
        const val = formValues[req.field_key]
        fd.append(`fields[${req.field_key}]`, val !== undefined && val !== null ? String(val) : '')
      }
    }

    const res: any = await $fetch(`${apiBase.value}/partner/verification/submit`, {
      method: 'POST',
      headers: authHeaders(),
      body: fd,
    })

    smasher.success(res?.message || 'Verification submitted! Your application is now pending Admin review.')
    isEditingSubmission.value = false
    if (authStore.user) {
      authStore.user.verification_status = 'pending'
    }
    await loadVerificationData()
  } catch (err: any) {
    smasher.error(err?.data?.message || 'Failed to submit partner verification.')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadVerificationData()
})
</script>

<template>
  <main class="min-h-screen bg-[#07150f] px-4 py-10">
    <div class="mx-auto max-w-3xl space-y-6">
      <!-- Header Card -->
      <section class="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl sm:p-8">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-start gap-4">
            <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Icon name="lucide:shield-check" class="h-6 w-6" />
            </div>
            <div>
              <p class="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
                ComboLojo Sport · Venue Partner Onboarding
              </p>
              <h1 class="mt-1 text-2xl font-black text-slate-900">
                Partner Verification
              </h1>
              <p class="mt-1 text-sm text-slate-600">
                Complete the verification requirements below so our team can approve your Venue Partner dashboard.
              </p>
            </div>
          </div>

          <span
            class="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-black uppercase tracking-wider"
            :class="[
              isApproved ? 'bg-emerald-100 text-emerald-800' :
              isRejectedOrChanges ? 'bg-rose-100 text-rose-800' :
              isPending ? 'bg-amber-100 text-amber-800' :
              'bg-slate-100 text-slate-700'
            ]"
          >
            {{ status.replace('_', ' ') }}
          </span>
        </div>

        <!-- Admin Feedback Banner -->
        <div
          v-if="adminFeedback && (isRejectedOrChanges || submission)"
          class="mt-5 rounded-2xl border p-4"
          :class="isRejectedOrChanges ? 'border-rose-200 bg-rose-50' : 'border-emerald-200 bg-emerald-50/70'"
        >
          <h2 class="text-xs font-black uppercase tracking-wider" :class="isRejectedOrChanges ? 'text-rose-800' : 'text-emerald-800'">
            Admin Review Feedback
          </h2>
          <p class="mt-1 whitespace-pre-line text-sm" :class="isRejectedOrChanges ? 'text-rose-900' : 'text-slate-800'">
            {{ adminFeedback }}
          </p>
        </div>

        <!-- New Requirements Notice for Pending Partners -->
        <div
          v-if="isPending && hasMissingNewRequirements"
          class="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <strong>Updated Requirements:</strong> Admin has added new required verification fields. Please complete them below and resubmit.
        </div>

        <!-- Loading -->
        <div v-if="loading" class="py-12 text-center text-sm text-slate-500">
          Loading verification requirements...
        </div>

        <!-- Approved State -->
        <div v-else-if="isApproved" class="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-4">
          <div class="text-3xl">🎉</div>
          <h2 class="text-lg font-black text-slate-900">Your Venue Partner Account is Approved!</h2>
          <p class="text-sm text-slate-600">
            All Partner Dashboard features, venue management, slots, and bookings are now active.
          </p>
          <NuxtLink
            to="/partner"
            class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-black text-white hover:bg-emerald-500"
          >
            Go to Partner Dashboard →
          </NuxtLink>
        </div>

        <!-- Pending Summary (when no missing fields and not editing) -->
        <div v-else-if="isPending && !showForm" class="mt-6 space-y-4">
          <div class="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
            <h2 class="text-base font-black text-slate-900">Verification Under Review</h2>
            <p class="mt-1 text-sm text-slate-600">
              Your verification details and documents have been submitted and are currently <strong>Pending</strong> Admin approval.
              Venue management features will unlock automatically once approved.
            </p>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              @click="isEditingSubmission = true"
            >
              Update Submitted Details
            </button>

            <NuxtLink
              to="/"
              class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-500"
            >
              Return to CombolojoSPORT
            </NuxtLink>
          </div>
        </div>

        <!-- Dynamic Admin-Configured Form -->
        <form v-else class="mt-6 space-y-5 border-t border-slate-100 pt-6" @submit.prevent="submitVerification">
          <div v-if="requirements.length === 0" class="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No active verification fields are currently configured. Submit below to request Partner approval.
          </div>

          <div v-for="req in requirements" :key="req.id" class="space-y-1.5">
            <label class="block text-xs font-bold text-slate-800">
              {{ req.label }}
              <span v-if="req.is_required" class="text-rose-500">*</span>
              <span v-else class="font-normal text-slate-400">(Optional)</span>
            </label>
            <p v-if="req.description" class="text-xs text-slate-500">{{ req.description }}</p>

            <!-- Dropdown -->
            <select
              v-if="req.field_type === 'dropdown'"
              v-model="formValues[req.field_key]"
              :required="req.is_required"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
            >
              <option value="">Select {{ req.label }}...</option>
              <option v-for="opt in req.options || []" :key="opt" :value="opt">{{ opt }}</option>
            </select>

            <!-- File / Document Upload -->
            <div v-else-if="isFileType(req.field_type)" class="space-y-2">
              <input
                type="file"
                :accept="acceptAttr(req.accepted_formats)"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                @change="handleFileChange(req, $event)"
              />
              <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>Accepted: {{ req.accepted_formats || 'pdf, jpg, jpeg, png' }} · Max {{ req.max_file_size_mb || 5 }}MB</span>
                <span v-if="existingDocs[req.field_key]" class="font-bold text-emerald-700">
                  Previously uploaded: {{ existingDocs[req.field_key]?.original_name }}
                </span>
              </div>
            </div>

            <!-- Number / Date / Text -->
            <input
              v-else
              v-model="formValues[req.field_key]"
              :type="req.field_type === 'number' ? 'number' : req.field_type === 'date' ? 'date' : 'text'"
              :required="req.is_required"
              :placeholder="`Enter ${req.label}`"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <NuxtLink
              to="/"
              class="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              ← Return to CombolojoSPORT
            </NuxtLink>

            <button
              type="submit"
              :disabled="submitting"
              class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-50"
            >
              {{ submitting ? 'Submitting...' : isRejectedOrChanges ? 'Resubmit Verification' : 'Submit Verification' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </main>
</template>
