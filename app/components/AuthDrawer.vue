<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'
import { getInternalRedirect } from '~/utils/internalRedirect'
import {
  getAccountLandingPath,
  getRegistrationLandingPath,
  isCustomerRole,
  isPartnerRole,
  type AccountType,
} from '~/utils/accountRoles'
import { authService } from '~/services/auth'
import brandLogo from '~/assets/images/venue.jpg'

interface Props {
  modelValue: boolean
  initialMode?: 'login' | 'register'
  redirectTo?: string
}

const props = withDefaults(defineProps<Props>(), {
  initialMode: 'login',
  redirectTo: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
  (e: 'authenticated', target: string): void
}>()

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const smasher = useSmasher()

const mode = ref<'login' | 'register' | 'forgot'>(
  props.initialMode === 'register' ? 'register' : 'login'
)
const forgotStep = ref<'request' | 'reset'>('request')
const isLogin = computed(() => mode.value === 'login')
const isRegister = computed(() => mode.value === 'register')
const isForgot = computed(() => mode.value === 'forgot')
const loading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const selectedAccountType = ref<AccountType>('customer')
const profilePhoto = ref<File | null>(null)

const form = reactive({
  name: '',
  email: '',
  phone: '',
  otp: '',
  password: '',
  confirmPassword: '',
  businessName: '',
})

const errors = reactive({
  name: '',
  email: '',
  phone: '',
  otp: '',
  password: '',
  confirmPassword: '',
  businessName: '',
  profilePhoto: '',
})

const activeRedirectQuery = computed(() => {
  if (props.redirectTo) return props.redirectTo
  return typeof route.query.redirect === 'string' ? route.query.redirect : ''
})

const isBookingRedirect = computed(() => {
  const redirect = getInternalRedirect(activeRedirectQuery.value)
  if (!redirect) return false

  const target = new URL(redirect, 'https://combolojo.internal')
  return /^\/venues\/[^/]+$/.test(target.pathname) &&
    ['1', 'website'].includes(target.searchParams.get('book') || '')
})

if (route.query.accountType === 'partner' && !isBookingRedirect.value) {
  selectedAccountType.value = 'partner'
}

watch(isBookingRedirect, (requiresCustomer) => {
  if (requiresCustomer) selectedAccountType.value = 'customer'
})

const resolveRedirect = (): string => {
  return getAccountLandingPath(authStore.user, activeRedirectQuery.value)
}

const validateName = () => {
  if (!isRegister.value) {
    errors.name = ''
    return true
  }

  const name = form.name.trim()

  if (!name) {
    errors.name = 'Full name is required'
    return false
  }

  if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters'
    return false
  }

  if (name.length > 50) {
    errors.name = 'Name must be less than 50 characters'
    return false
  }

  errors.name = ''
  return true
}

const validateEmail = () => {
  const email = form.email.trim()

  if (!email) {
    errors.email = 'Email is required'
    return false
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) {
    errors.email = 'Please enter a valid email address'
    return false
  }

  errors.email = ''
  return true
}

const validatePhone = () => {
  if (!isRegister.value) {
    errors.phone = ''
    return true
  }

  const phone = form.phone.replace(/\s+/g, '')

  if (!phone) {
    errors.phone = 'Phone number is required'
    return false
  }

  const phoneRegex = /^\+?[0-9]{9,15}$/

  if (!phoneRegex.test(phone)) {
    errors.phone = 'Enter a valid phone number, e.g. +251911111111'
    return false
  }

  errors.phone = ''
  return true
}

const validateOtp = () => {
  if (!isForgot.value || forgotStep.value !== 'reset') {
    errors.otp = ''
    return true
  }

  if (!form.otp.trim()) {
    errors.otp = 'Reset code or OTP is required'
    return false
  }

  errors.otp = ''
  return true
}

const validatePassword = () => {
  if (isForgot.value && forgotStep.value === 'request') {
    errors.password = ''
    return true
  }

  if (!form.password) {
    errors.password = 'Password is required'
    return false
  }

  if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    return false
  }

  if (!isLogin.value && form.password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer'
    return false
  }

  if (
    !isLogin.value &&
    (!/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/[0-9]/.test(form.password) ||
      !/[^A-Za-z0-9]/.test(form.password))
  ) {
    errors.password = 'Use uppercase and lowercase letters, a number, and a symbol'
    return false
  }

  errors.password = ''
  return true
}

const validateConfirmPassword = () => {
  if (!isRegister.value && !(isForgot.value && forgotStep.value === 'reset')) {
    errors.confirmPassword = ''
    return true
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password'
    return false
  }

  if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match'
    return false
  }

  errors.confirmPassword = ''
  return true
}

const validateRegistrationDetails = () => {
  if (!isRegister.value) return true

  errors.profilePhoto =
    profilePhoto.value &&
    (!['image/jpeg', 'image/png', 'image/webp'].includes(profilePhoto.value.type) ||
      profilePhoto.value.size > 5 * 1024 * 1024)
      ? 'Profile photo must be a JPEG, PNG, or WebP image smaller than 5 MB'
      : ''
  errors.businessName =
    selectedAccountType.value === 'partner' &&
    form.businessName.trim().length > 150
      ? 'Business name must be 150 characters or fewer'
      : ''

  return !errors.profilePhoto && !errors.businessName
}

const clearRegistrationErrors = () => {
  errors.businessName = ''
  errors.profilePhoto = ''
}

const selectedFile = (event: Event) =>
  (event.target as HTMLInputElement).files?.[0] || null

const handlePasswordInput = () => {
  errors.password = ''
  if (form.confirmPassword) validateConfirmPassword()
}

const validateAll = () => {
  const nameValid = validateName()
  const emailValid = validateEmail()
  const phoneValid = validatePhone()
  const otpValid = validateOtp()
  const passwordValid = validatePassword()
  const confirmPasswordValid = validateConfirmPassword()
  const registrationDetailsValid = validateRegistrationDetails()

  return (
    nameValid &&
    emailValid &&
    phoneValid &&
    otpValid &&
    passwordValid &&
    confirmPasswordValid &&
    registrationDetailsValid
  )
}

const getFirstValidationError = () =>
  errors.name ||
  errors.phone ||
  errors.email ||
  errors.otp ||
  errors.password ||
  errors.confirmPassword ||
  errors.businessName ||
  errors.profilePhoto ||
  'Please fix the highlighted fields.'

const isFormValid = computed(() => {
  if (isForgot.value) {
    if (forgotStep.value === 'request') {
      return !!form.email.trim() && !errors.email
    }

    return (
      !!form.email.trim() &&
      !errors.email &&
      !!form.otp.trim() &&
      !errors.otp &&
      form.password.length >= 12 &&
      form.password.length <= 72 &&
      !errors.password &&
      !!form.confirmPassword &&
      form.confirmPassword === form.password &&
      !errors.confirmPassword
    )
  }

  if (isLogin.value) {
    return (
      !!form.email.trim() &&
      !errors.email &&
      !!form.password &&
      form.password.length >= 6 &&
      !errors.password
    )
  }

  return (
    !!form.name.trim() &&
    !errors.name &&
    !!form.email.trim() &&
    !errors.email &&
    !!form.phone.trim() &&
    !errors.phone &&
    form.password.length >= 12 &&
    form.password.length <= 72 &&
    !errors.password &&
    !!form.confirmPassword &&
    form.confirmPassword === form.password &&
    !errors.confirmPassword &&
    !errors.profilePhoto &&
    !errors.businessName &&
    (selectedAccountType.value === 'customer' ||
      form.businessName.trim().length <= 150)
  )
})

const clearErrors = () => {
  errors.name = ''
  errors.email = ''
  errors.phone = ''
  errors.otp = ''
  errors.password = ''
  errors.confirmPassword = ''
  clearRegistrationErrors()
}

const setMode = (nextMode: 'login' | 'register' | 'forgot') => {
  if (mode.value === nextMode) return

  mode.value = nextMode
  forgotStep.value = 'request'
  showPassword.value = false
  showConfirmPassword.value = false

  form.otp = ''
  form.password = ''
  form.confirmPassword = ''

  clearErrors()
}

const extractErrorMessage = (error: unknown): string => {
  if (typeof error !== 'object' || error === null) {
    return 'Connection error. Please check the backend.'
  }

  const failure = error as {
    message?: unknown
    response?: {
      data?: {
        message?: unknown
        errors?: Record<string, unknown>
      }
    }
  }
  const data = failure.response?.data
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message
  }
  const validationMessage = Object.values(data?.errors || {})
    .flatMap((messages) => Array.isArray(messages) ? messages : [messages])
    .find((message) => typeof message === 'string' && message.trim())
  if (typeof validationMessage === 'string') return validationMessage
  if (typeof failure.message === 'string' && failure.message.trim()) {
    return failure.message
  }
  return 'Connection error. Please check the backend.'
}

const applyRegistrationValidationErrors = (error: unknown) => {
  if (typeof error !== 'object' || error === null) return

  const failure = error as {
    response?: { data?: { errors?: Record<string, unknown> } }
    data?: { errors?: Record<string, unknown> }
    errors?: Record<string, unknown>
  }
  const serverErrors =
    failure.response?.data?.errors || failure.data?.errors || failure.errors
  if (!serverErrors) return

  const fieldMap: Record<string, keyof typeof errors> = {
    name: 'name',
    full_name: 'name',
    phone: 'phone',
    phone_number: 'phone',
    email: 'email',
    password: 'password',
    password_confirmation: 'confirmPassword',
    confirm_password: 'confirmPassword',
    profile_photo: 'profilePhoto',
    avatar: 'profilePhoto',
    business_name: 'businessName',
    organization_name: 'businessName',
  }

  for (const [field, value] of Object.entries(serverErrors)) {
    const target = fieldMap[field.toLowerCase()]
    const message = Array.isArray(value) ? value[0] : value
    if (target && typeof message === 'string') errors[target] = message
  }
}

const hideDrawer = () => {
  emit('update:modelValue', false)
}

const closeDrawer = () => {
  hideDrawer()
  emit('close')
}

const registrationPayload = () => {
  const payload = new FormData()
  payload.append('name', form.name.trim())
  payload.append('phone', form.phone.replace(/\s+/g, ''))
  payload.append('email', form.email.trim())
  payload.append('password', form.password)
  payload.append('password_confirmation', form.confirmPassword)
  payload.append('account_type', selectedAccountType.value)

  if (profilePhoto.value) payload.append('profile_photo', profilePhoto.value)
  if (selectedAccountType.value === 'partner' && form.businessName.trim()) {
    payload.append('business_name', form.businessName.trim())
  }

  return payload
}

const handleRegistration = async () => {
  const accountType = selectedAccountType.value
  const response: any = await authService.register(registrationPayload())
  const responseData = response
  const data = responseData?.data ?? responseData

  if (responseData?.success === false || data?.success === false) {
    applyRegistrationValidationErrors(responseData)
    if (data !== responseData) applyRegistrationValidationErrors(data)
    throw new Error(
      String(responseData?.message || data?.message || 'Registration failed.'),
    )
  }

  const token = data?.token || responseData?.token
  const user = data?.user || responseData?.user
  const nextScreen = String(data?.next_screen || responseData?.next_screen || '')
    .trim()
    .toLowerCase()
  const otpRequired =
    Boolean(
      data?.requires_otp ??
        responseData?.requires_otp ??
        data?.otp_required ??
        responseData?.otp_required,
    ) || ['otp', 'verify_otp', 'verification'].includes(nextScreen)
  const emailVerified = Boolean(user?.email_verified_at || user?.email_verified)

  if (token && emailVerified && !otpRequired) {
    authStore.saveAuth(token, user || null)
    const authenticatedUser = user?.role
      ? user
      : await authStore.fetchUser()
    const roleMatchesAccountType =
      accountType === 'partner'
        ? isPartnerRole(authenticatedUser?.role)
        : isCustomerRole(authenticatedUser?.role)

    if (!roleMatchesAccountType) {
      authStore.logout()
      throw new Error('Registration did not return the selected account role.')
    }

    const destination = getRegistrationLandingPath(
      accountType,
      authenticatedUser,
      accountType === 'customer' ? activeRedirectQuery.value : null,
    )
    smasher.success(
      responseData?.message || 'Your account has been created successfully.',
    )
    emit('authenticated', destination)
    hideDrawer()
    setTimeout(() => router.replace(destination), 250)
    return
  }

  authStore.tempAccountType = accountType
  authStore.tempEmail = form.email.trim()
  authStore.tempPhone = form.phone.trim()
  authStore.tempName = form.name.trim()
  authStore.tempPassword = ''

  if (!otpRequired) {
    const otpResponse = await authStore.sendOTP({
      email: form.email.trim(),
      phone: form.phone.trim(),
      name: form.name.trim(),
    })
    if (!otpResponse?.success) {
      throw new Error(otpResponse?.message || 'Unable to send verification code.')
    }
  }

  const redirect =
    accountType === 'customer'
      ? getInternalRedirect(activeRedirectQuery.value)
      : null
  smasher.success(responseData?.message || 'Verification code sent.')
  emit('authenticated', '/auth/otp')
  hideDrawer()
  await router.push({
    path: '/auth/otp',
    query: {
      email: form.email.trim(),
      accountType,
      ...(redirect ? { redirect } : {}),
    },
  })
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.modelValue) {
    closeDrawer()
  }
}

watch(
  () => props.initialMode,
  (nextMode) => {
    mode.value = nextMode === 'register' ? 'register' : 'login'
    forgotStep.value = 'request'
    clearErrors()
  }
)

watch(
  () => props.modelValue,
  (open) => {
    if (!import.meta.client) return
    document.body.style.overflow = open ? 'hidden' : ''
  },
  { immediate: true }
)

onMounted(() => {
  authStore.init()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', handleKeydown)
    document.body.style.overflow = ''
  }
})

const handleSubmit = async () => {
  if (loading.value) return

  if (!validateAll()) {
    smasher.error(getFirstValidationError())
    return
  }

  loading.value = true

  try {
    if (isForgot.value) {
      if (forgotStep.value === 'request') {
        const res = await authStore.forgotPassword({
          email: form.email.trim(),
        })

        if (res?.success) {
          smasher.success(
            res?.message || 'Reset link or OTP sent! Check your email.'
          )
          const nextScreen = res?.data?.next_screen || res?.next_screen
          if (nextScreen === 'reset_password' || res?.requires_otp) {
            forgotStep.value = 'reset'
          }
        } else {
          smasher.error(
            res?.message || 'Unable to send reset link. Please try again.'
          )
        }
      } else {
        const res = await authStore.resetPassword({
          email: form.email.trim(),
          otp: form.otp.trim(),
          password: form.password,
          password_confirmation: form.confirmPassword,
        })

        if (res?.success) {
          smasher.success(
            res?.message || 'Password reset successfully! Please sign in.'
          )
          setMode('login')
        } else {
          smasher.error(
            res?.message || 'Unable to reset password. Please check your code.'
          )
        }
      }
    } else if (isLogin.value) {
      const res = await authStore.login({
        email: form.email.trim(),
        password: form.password,
      })

      if (res?.success) {
        if (authStore.token && !authStore.user?.role) {
          await authStore.fetchUser()
        }
        smasher.success('Login successful!')
        const target = resolveRedirect()
        emit('authenticated', target)
        hideDrawer()

        setTimeout(() => {
          router.replace(target)
        }, 250)
      } else {
        smasher.error(
          res?.message || 'Login failed. Please check your credentials.'
        )
      }
    } else {
      await handleRegistration()
    }
  } catch (error: unknown) {
    if (isRegister.value) applyRegistrationValidationErrors(error)
    smasher.error(extractErrorMessage(error))
    console.error('Authentication error:', error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="relative z-[110]"
      :class="modelValue ? 'pointer-events-auto' : 'pointer-events-none'"
    >
      <!-- Backdrop -->
      <Transition
        enter-active-class="transition-opacity duration-300 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-opacity duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="modelValue"
          aria-hidden="true"
          class="fixed inset-0 z-[110] overflow-hidden backdrop-blur-[1.5px]"
          style="
            background-image:
              radial-gradient(circle at 18% 22%, rgba(16, 185, 129, 0.22), transparent 52%),
              linear-gradient(105deg, rgba(6, 36, 24, 0.34) 0%, rgba(10, 22, 18, 0.56) 58%, rgba(7, 12, 10, 0.78) 100%);
          "
          @click="closeDrawer"
        />
      </Transition>

      <!-- Right Slide-Over Panel -->
      <Transition
        enter-active-class="transform transition duration-300 ease-out"
        enter-from-class="translate-x-full"
        enter-to-class="translate-x-0"
        leave-active-class="transform transition duration-200 ease-in"
        leave-from-class="translate-x-0"
        leave-to-class="translate-x-full"
      >
        <aside
          v-if="modelValue"
          role="dialog"
          aria-modal="true"
          :aria-label="
            isForgot
              ? 'Reset your CombolojoSPORT password'
              : isLogin
                ? 'Sign in to CombolojoSPORT'
                : 'Register at CombolojoSPORT'
          "
          class="fixed inset-y-0 right-0 z-[120] flex w-full max-w-[440px] flex-col border-l border-slate-200 bg-white text-[#0f172a] shadow-2xl"
        >
          <!-- Top Header -->
          <header
            class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4"
          >
            <NuxtLink
              to="/"
              class="inline-flex items-center"
              aria-label="CombolojoSPORT Home"
              @click="hideDrawer"
            >
              <img
                :src="brandLogo"
                alt="CombolojoSPORT Logo"
                class="h-11 w-auto max-w-[180px] object-contain"
              />
            </NuxtLink>

            <button
              type="button"
              aria-label="Close authentication drawer"
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl leading-none text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
              @click="closeDrawer"
            >
              ×
            </button>
          </header>

          <!-- Drawer Body -->
          <div class="flex-1 overflow-y-auto bg-white px-6 py-6">
            <!-- Mode Switcher -->
            <div
              v-if="!isForgot"
              class="mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold"
            >
              <button
                type="button"
                class="rounded-lg py-2 transition"
                :class="
                  isLogin
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                "
                @click="setMode('login')"
              >
                Sign In
              </button>
              <button
                type="button"
                class="rounded-lg py-2 transition"
                :class="
                  isRegister
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                "
                @click="setMode('register')"
              >
                Register
              </button>
            </div>

            <div class="mb-6">
              <h1 class="text-2xl font-extrabold tracking-tight text-slate-900">
                {{
                  isForgot
                    ? forgotStep === 'reset'
                      ? 'Reset Password'
                      : 'Forgot Password'
                    : isLogin
                      ? isBookingRedirect
                        ? 'Customer Sign In'
                        : 'Welcome Back'
                      : 'Create Account'
                }}
              </h1>
              <p class="mt-1.5 text-sm text-slate-600">
                {{
                  isForgot
                    ? forgotStep === 'reset'
                      ? 'Enter the reset code sent to your email and choose a new password.'
                      : 'Enter your email address and we will send you a reset link or OTP.'
                    : isLogin
                      ? isBookingRedirect
                        ? 'Sign in with your Customer account to continue booking.'
                        : 'Sign in with your email and password to continue.'
                      : 'Choose a Customer or Venue Partner account to get started.'
                }}
              </p>

              <p
                v-if="activeRedirectQuery && !isForgot"
                class="mt-4 break-all rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
              >
                Please sign in to continue to {{ activeRedirectQuery }}
              </p>
            </div>

            <form class="space-y-4 bg-white" novalidate @submit.prevent="handleSubmit">
              <section
                v-if="isRegister"
                aria-label="Choose account type"
                class="space-y-2"
              >
                <h2 class="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Choose account type
                </h2>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    class="rounded-xl border p-3 text-left transition"
                    :class="
                      selectedAccountType === 'customer'
                        ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                        : 'border-slate-200 hover:border-emerald-300'
                    "
                    :aria-pressed="selectedAccountType === 'customer'"
                    @click="
                      selectedAccountType = 'customer';
                      clearRegistrationErrors()
                    "
                  >
                    <span class="block text-sm font-bold text-slate-900">
                      Customer
                    </span>
                    <span class="mt-1 block text-[11px] leading-4 text-slate-600">
                      Discover and book sports venues.
                    </span>
                  </button>
                  <button
                    type="button"
                    class="rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50"
                    :class="
                      selectedAccountType === 'partner'
                        ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                        : 'border-slate-200 hover:border-emerald-300'
                    "
                    :disabled="isBookingRedirect"
                    :aria-pressed="selectedAccountType === 'partner'"
                    @click="
                      selectedAccountType = 'partner';
                      clearRegistrationErrors()
                    "
                  >
                    <span class="block text-sm font-bold text-slate-900">
                      Venue Partner
                    </span>
                    <span class="mt-1 block text-[11px] leading-4 text-slate-600">
                      Register and manage sports facilities.
                    </span>
                  </button>
                </div>
                <p
                  v-if="isBookingRedirect"
                  class="text-[11px] leading-4 text-amber-700"
                >
                  Website bookings require a Customer account.
                </p>
              </section>

              <div v-if="isRegister">
                <label
                  for="auth-drawer-name"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Full Name *
                </label>
                <input
                  id="auth-drawer-name"
                  v-model="form.name"
                  type="text"
                  autocomplete="name"
                  placeholder="e.g. Abebe Balcha"
                  maxlength="50"
                  :aria-invalid="!!errors.name"
                  class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  :class="errors.name ? 'border-red-500' : 'border-slate-300'"
                  @blur="validateName"
                  @input="errors.name = ''"
                />
                <p v-if="errors.name" class="mt-1 text-xs text-red-600">
                  {{ errors.name }}
                </p>
              </div>

              <div v-if="isRegister">
                <label
                  for="auth-drawer-phone"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Mobile Number *
                </label>
                <input
                  id="auth-drawer-phone"
                  v-model="form.phone"
                  type="tel"
                  autocomplete="tel"
                  placeholder="+251911111111"
                  :aria-invalid="!!errors.phone"
                  class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  :class="errors.phone ? 'border-red-500' : 'border-slate-300'"
                  @blur="validatePhone"
                  @input="errors.phone = ''"
                />
                <p v-if="errors.phone" class="mt-1 text-xs text-red-600">
                  {{ errors.phone }}
                </p>
              </div>

              <template v-if="isRegister">
                <div>
                  <label
                    for="auth-drawer-profile-photo"
                    class="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Profile Photo (optional)
                  </label>
                  <input
                    id="auth-drawer-profile-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    class="auth-drawer-input w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
                    @change="profilePhoto = selectedFile($event); errors.profilePhoto = ''"
                  />
                  <p v-if="errors.profilePhoto" class="mt-1 text-xs text-red-600">
                    {{ errors.profilePhoto }}
                  </p>
                </div>
                <div v-if="selectedAccountType === 'partner'">
                  <label
                    for="auth-drawer-business-name"
                    class="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Business / Organization Name (optional)
                  </label>
                  <input
                    id="auth-drawer-business-name"
                    v-model="form.businessName"
                    type="text"
                    autocomplete="organization"
                    placeholder="Organization name"
                    maxlength="150"
                    :aria-invalid="!!errors.businessName"
                    class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    :class="errors.businessName ? 'border-red-500' : 'border-slate-300'"
                    @blur="validateRegistrationDetails"
                    @input="errors.businessName = ''"
                  />
                  <p v-if="errors.businessName" class="mt-1 text-xs text-red-600">
                    {{ errors.businessName }}
                  </p>
                </div>
              </template>

              <div>
                <label
                  for="auth-drawer-email"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email Address *
                </label>
                <input
                  id="auth-drawer-email"
                  v-model="form.email"
                  type="email"
                  autocomplete="email"
                  placeholder="example@gmail.com"
                  :aria-invalid="!!errors.email"
                  class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  :class="errors.email ? 'border-red-500' : 'border-slate-300'"
                  @blur="validateEmail"
                  @input="errors.email = ''"
                />
                <p v-if="errors.email" class="mt-1 text-xs text-red-600">
                  {{ errors.email }}
                </p>
              </div>

              <div v-if="isForgot && forgotStep === 'reset'">
                <label
                  for="auth-drawer-otp"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Reset Code / OTP *
                </label>
                <input
                  id="auth-drawer-otp"
                  v-model="form.otp"
                  type="text"
                  autocomplete="one-time-code"
                  placeholder="Enter the code from your email"
                  :aria-invalid="!!errors.otp"
                  class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  :class="errors.otp ? 'border-red-500' : 'border-slate-300'"
                  @blur="validateOtp"
                  @input="errors.otp = ''"
                />
                <p v-if="errors.otp" class="mt-1 text-xs text-red-600">
                  {{ errors.otp }}
                </p>
              </div>

              <div v-if="!isForgot || forgotStep === 'reset'">
                <label
                  for="auth-drawer-password"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  {{ isForgot ? 'New Password *' : 'Password *' }}
                </label>
                <div class="relative">
                  <input
                    id="auth-drawer-password"
                    v-model="form.password"
                    :type="showPassword ? 'text' : 'password'"
                    :autocomplete="isLogin ? 'current-password' : 'new-password'"
                    :placeholder="isLogin ? 'Enter your password' : 'Create a password'"
                    :minlength="isLogin ? 6 : 12"
                    :maxlength="isLogin ? undefined : 72"
                    :aria-invalid="!!errors.password"
                    class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    :class="errors.password ? 'border-red-500' : 'border-slate-300'"
                    @blur="validatePassword"
                    @input="handlePasswordInput"
                  />
                  <button
                    type="button"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-emerald-600"
                    @click="showPassword = !showPassword"
                  >
                    <svg
                      v-if="!showPassword"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <svg
                      v-else
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M17.94 17.94A10.94 10.94 0 0112 19c-7 0-11-7-11-7a21.77 21.77 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 5c7 0 11 7 11 7a21.8 21.8 0 01-3.16 4.19M1 1l22 22" />
                    </svg>
                  </button>
                </div>
                <p v-if="errors.password" class="mt-1 text-xs text-red-600">
                  {{ errors.password }}
                </p>
                <p v-else-if="isRegister || (isForgot && forgotStep === 'reset')" class="mt-1 text-xs text-slate-500">
                  Use 12+ characters with uppercase and lowercase letters, a number, and a symbol.
                </p>
                <div v-if="isLogin" class="mt-2 flex justify-end">
                  <button
                    type="button"
                    class="text-xs font-semibold text-emerald-600 transition hover:text-emerald-700 hover:underline"
                    @click="setMode('forgot')"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <div v-if="isRegister || (isForgot && forgotStep === 'reset')">
                <label
                  for="auth-drawer-confirm-password"
                  class="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Confirm Password *
                </label>
                <div class="relative">
                  <input
                    id="auth-drawer-confirm-password"
                    v-model="form.confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'"
                    autocomplete="new-password"
                    placeholder="Re-enter your password"
                    minlength="12"
                    maxlength="72"
                    :aria-invalid="!!errors.confirmPassword"
                    class="auth-drawer-input w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    :class="errors.confirmPassword ? 'border-red-500' : 'border-slate-300'"
                    @blur="validateConfirmPassword"
                    @input="errors.confirmPassword = ''"
                  />
                  <button
                    type="button"
                    :aria-label="
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    "
                    class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-emerald-600"
                    @click="showConfirmPassword = !showConfirmPassword"
                  >
                    <svg
                      v-if="!showConfirmPassword"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <svg
                      v-else
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M17.94 17.94A10.94 10.94 0 0112 19c-7 0-11-7-11-7a21.77 21.77 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 5c7 0 11 7 11 7a21.8 21.8 0 01-3.16 4.19M1 1l22 22" />
                    </svg>
                  </button>
                </div>
                <p v-if="errors.confirmPassword" class="mt-1 text-xs text-red-600">
                  {{ errors.confirmPassword }}
                </p>
              </div>

              <button
                type="submit"
                :disabled="loading"
                :data-form-valid="isFormValid"
                class="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 text-sm font-extrabold tracking-wide text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  v-if="loading"
                  class="h-5 w-5 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  />
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                {{
                  loading
                    ? 'PLEASE WAIT...'
                    : isForgot
                      ? forgotStep === 'reset'
                        ? 'RESET PASSWORD'
                        : 'SEND RESET LINK / OTP'
                      : isLogin
                        ? 'SIGN IN'
                        : 'CREATE ACCOUNT'
                }}
              </button>
            </form>

            <!-- Mode Footer Prompt -->
            <div v-if="isForgot" class="mt-5 space-y-2 text-center text-sm text-slate-600">
              <p v-if="forgotStep === 'request'">
                Already have a reset code?
                <button
                  type="button"
                  class="ml-1 font-bold text-emerald-600 transition hover:text-emerald-700 hover:underline"
                  @click="forgotStep = 'reset'"
                >
                  Enter code
                </button>
              </p>
              <p v-else>
                Need a new code?
                <button
                  type="button"
                  class="ml-1 font-bold text-emerald-600 transition hover:text-emerald-700 hover:underline"
                  @click="forgotStep = 'request'"
                >
                  Resend link / OTP
                </button>
              </p>
              <p>
                <button
                  type="button"
                  class="font-bold text-emerald-600 transition hover:text-emerald-700 hover:underline"
                  @click="setMode('login')"
                >
                  ← Back to Sign In
                </button>
              </p>
            </div>

            <p v-else class="mt-6 text-center text-sm text-slate-600">
              {{ isLogin ? "Don't have an account?" : 'I have an account?' }}
              <button
                type="button"
                class="ml-1 font-bold text-emerald-600 transition hover:text-emerald-700"
                @click="setMode(isLogin ? 'register' : 'login')"
              >
                {{ isLogin ? 'Register here' : 'Login' }}
              </button>
            </p>
          </div>

          <!-- Drawer Footer -->
          <footer
            class="flex items-center justify-center gap-3 border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500"
          >
            <NuxtLink
              to="/"
              class="transition hover:text-emerald-600"
              @click="hideDrawer"
            >
              Back to home
            </NuxtLink>
            <span aria-hidden="true">·</span>
            <NuxtLink
              to="/policy"
              class="transition hover:text-emerald-600"
              @click="hideDrawer"
            >
              Terms &amp; Privacy
            </NuxtLink>
          </footer>
        </aside>
      </Transition>
    </div>
  </Teleport>
</template>

<style scoped>
.auth-drawer-input:-webkit-autofill,
.auth-drawer-input:-webkit-autofill:hover,
.auth-drawer-input:-webkit-autofill:focus,
.auth-drawer-input:-webkit-autofill:active {
  -webkit-box-shadow: 0 0 0 1000px #ffffff inset;
  box-shadow: 0 0 0 1000px #ffffff inset;
  -webkit-text-fill-color: #0f172a;
  caret-color: #0f172a;
  transition: background-color 9999s ease-in-out 0s;
}
</style>