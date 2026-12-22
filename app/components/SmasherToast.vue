<script setup lang="ts">
import { useSmasher } from '~/composables/useSmasher'

const { messages, dismiss } = useSmasher()
</script>

<template>
  <Teleport to="body">
    <div
      aria-live="polite"
      aria-atomic="true"
      class="pointer-events-none fixed inset-x-3 top-16 z-[130] flex flex-col gap-2 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-full sm:max-w-sm"
    >
      <TransitionGroup
        enter-active-class="transition duration-250 ease-out"
        enter-from-class="translate-y-2 opacity-0 sm:translate-x-4 sm:translate-y-0"
        enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="translate-y-1 opacity-0 sm:translate-x-4 sm:translate-y-0"
      >
        <div
          v-for="item in messages"
          :key="item.id"
          role="status"
          class="pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-md"
          :class="{
            'border-emerald-500/40 bg-slate-900/95 text-emerald-200':
              item.type === 'success',
            'border-red-500/40 bg-slate-900/95 text-red-200':
              item.type === 'error',
            'border-slate-700 bg-slate-900/95 text-slate-100':
              item.type === 'info',
          }"
        >
          <span
            class="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
            :class="{
              'bg-emerald-400': item.type === 'success',
              'bg-red-400': item.type === 'error',
              'bg-sky-400': item.type === 'info',
            }"
          />
          <p class="flex-1 leading-snug font-medium">
            {{ item.message }}
          </p>
          <button
            type="button"
            aria-label="Dismiss notification"
            class="-mr-1 -mt-0.5 rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            @click="dismiss(item.id)"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clip-rule="evenodd"
              />
            </svg>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>