<template>
  <div
    v-if="visible"
    class="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950"
    role="status"
  >
    <p class="text-sm font-medium">
      {{ vendOnly ? 'Vend-only mode' : 'Vendease admin sign-in needed' }}
    </p>
    <p class="mt-1 text-sm text-amber-900">
      <template v-if="vendOnly">
        Customer admin APIs stay off. Payments and other vend pages still use your vend login.
      </template>
      <template v-else-if="loginFailed">
        Vendease admin sign-in failed, so this session has no access token. Customer lists will not load. Retry sign-in, or continue in vend-only mode.
      </template>
      <template v-else>
        This admin session has no vendease access token. Customer lists will not load. Retry sign-in, or continue in vend-only mode.
      </template>
    </p>
    <div class="mt-3 flex flex-wrap gap-2">
      <Button size="sm" class="rounded-lg bg-blue-600 hover:bg-blue-700" @click="retry">
        Retry sign-in
      </Button>
      <Button
        v-if="!vendOnly"
        size="sm"
        variant="outline"
        class="rounded-lg bg-white"
        @click="continueVendOnly"
      >
        Vend-only mode
      </Button>
    </div>
  </div>
</template>

<script setup>
import {
  getVendeaseAccessToken,
  isAdminSession,
  isVendeaseAdminLoginFailed,
  isVendeaseAdminVendOnly,
  setVendeaseAdminVendOnly,
} from '~/services/auth/session'

const vendOnly = ref(isVendeaseAdminVendOnly())
const loginFailed = ref(isVendeaseAdminLoginFailed())
const visible = computed(() => isAdminSession() && !getVendeaseAccessToken())

function retry() {
  navigateTo('/login')
}

function continueVendOnly() {
  setVendeaseAdminVendOnly()
  vendOnly.value = true
}
</script>
