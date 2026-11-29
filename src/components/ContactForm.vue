<script setup lang="ts">
import { ref, onMounted } from 'vue'

// Keep in sync with CONTACT_SUBJECTS in the BE (app/routes/contact.py)
const subjectOptions = [
  'General inquiry',
  'Partnership opportunity',
  'Media inquiry',
  'Technical support',
  'Other',
]

// Field styling in the P4A color family ($reset replaces the global FormKit bg-white)
// wrapper: the Genesis theme CSS (imported in Layout.astro) caps .formkit-wrapper at 20em; lift it so fields fill their column
const fieldClasses = {
  wrapper: 'max-w-none!',
  inner: '$reset border border-p4a-body-text rounded-lg overflow-hidden focus-within:border-p4a-ink bg-p4a-surface',
  input: '$reset w-full px-4 py-2 border-none focus:outline-none bg-p4a-surface text-p4a-ink placeholder:text-p4a-faint',
}

// Single-line fields share one fixed height so text inputs and the select line up
const lineClasses = {
  ...fieldClasses,
  input: `${fieldClasses.input} h-11`,
}

// Select: $reset drops the theme's icon positioning, so pin the chevron right + vertically centered.
// Empty select (FormKit sets data-placeholder) uses the faint placeholder color like the text fields.
const selectClasses = {
  ...fieldClasses,
  inner: `${fieldClasses.inner} relative`,
  input: `${fieldClasses.input} h-11 appearance-none pr-10 cursor-pointer data-placeholder:text-p4a-faint`,
  selectIcon: '$reset absolute right-3 top-1/2 -translate-y-1/2 flex w-5 h-5 pointer-events-none text-p4a-ink [&>svg]:w-full [&>svg]:h-full [&_path]:stroke-current [&_path]:stroke-[0.75]',
}

// Time trap: signed load-time token from the BE; it rejects submits sooner than 3s after load
const formToken = ref<string | null>(null)
onMounted(async () => {
  try {
    const res = await fetch(`${import.meta.env.PUBLIC_CONTACT_ENDPOINT_URL}/token`, {
      headers: { 'x-api-key': import.meta.env.PUBLIC_P4A_API_KEY },
    })
    if (res.ok) formToken.value = (await res.json()).token
  } catch {
    // submit will report the error
  }
})

const isSubmitted = ref(false)
const isSending = ref(false)
const errorMessage = ref('')

const submitForm = async (data: any) => {
  errorMessage.value = ''
  isSending.value = true
  try {
    const response = await fetch(import.meta.env.PUBLIC_CONTACT_ENDPOINT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': import.meta.env.PUBLIC_P4A_API_KEY,
      },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        organization: data.organization || null,
        subject: data.subject,
        message: data.message,
        website: data.website || null, // honeypot
        token: formToken.value,          // time trap
      }),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      errorMessage.value = error.detail || 'Something went wrong. Please try again.'
      return
    }
    isSubmitted.value = true
  } catch {
    errorMessage.value = 'Unable to send right now. Please try again later.'
  } finally {
    isSending.value = false
  }
}
</script>

<template>
  <div>
    <div v-if="isSubmitted" class="text-center py-12">
      <h2 class="text-3xl font-bold text-p4a-ink mb-4">Thanks for reaching out!</h2>
      <p class="text-lg">We'll be in touch.</p>
    </div>

    <FormKit v-else type="form" @submit="submitForm" :actions="false">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4">
        <FormKit type="text" name="name" label="Name" placeholder="Full name" validation="required|length:1,200" :classes="lineClasses" />
        <FormKit type="email" name="email" label="Email" placeholder="Email address" validation="required|email" :classes="lineClasses" />
        <FormKit
          type="select"
          name="subject"
          label="Subject"
          placeholder="Select a subject"
          :options="subjectOptions"
          validation="required"
          :classes="selectClasses"
        />
        <FormKit type="text" name="organization" label="Organization (optional)" validation="length:0,200" :classes="lineClasses" />
      </div>

      <FormKit
        type="textarea"
        name="message"
        label="Message"
        placeholder="How can we help?"
        rows="6"
        validation="required|length:10,5000"
        :classes="fieldClasses"
      />

      <!-- Honeypot: hidden from people, bots fill it in -->
      <FormKit
        type="text"
        name="website"
        label="Website"
        tabindex="-1"
        autocomplete="off"
        :classes="{ outer: 'absolute -left-[9999px]' }"
        aria-hidden="true"
      />

      <p v-if="errorMessage" class="text-sm text-p4a-danger mb-3">{{ errorMessage }}</p>

      <button
        type="submit"
        :disabled="isSending"
        class="bg-p4a-ink hover:bg-p4a-body-text transition-colors text-white font-semibold px-8 py-3 rounded-lg cursor-pointer disabled:opacity-50"
      >
        {{ isSending ? 'Sending…' : 'Send message' }}
      </button>
    </FormKit>
  </div>
</template>
