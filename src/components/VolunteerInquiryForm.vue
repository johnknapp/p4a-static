<script setup lang="ts">
// Volunteer inquiry form: plain inputs on one page (no FormKit). The FormKit multi-step version is kept
// in VolunteerInquiryFormFormKit.vue; to switch back, swap the two file names.
// Two columns from lg up to reduce scrolling; one column below.
import { ref, computed } from 'vue'

const skills = [
  'Research & Analysis',
  'Strategy & Systems Thinking',
  'Writing & Messaging',
  'Community & Stakeholder Engagement',
  'Facilitation & Alignment',
  'Execution & Project Management',
  'Technical Build (Engineering / Data / Product)',
  'Review & Critical Feedback'
]

const strengths = [
  'Adaptability', 'Analytical', 'Communication', 'Courage', 'Creativity', 'Curiosity', 'Empathy', 'Fairness',
  'Integrity', 'Judgment', 'Leadership', 'Organization', 'Perseverance', 'Relationship-Building',
  'Strategic Perspective', 'Teamwork'
]
const MAX_STRENGTHS = 8

const availabilityOptions = ['1–2 hours', '3–5 hours', '5–10 hours', '10+ hours', 'It varies']

const introduction = ref('')
const availability = ref('')
const primarySkill = ref('')
const secondarySkill = ref('')
const selectedStrengths = ref<string[]>([])
const name = ref('')
const email = ref('')

const submitAttempted = ref(false)
const isSubmitting = ref(false)
const isSubmitted = ref(false)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Errors show only after a submit attempt
const errors = computed(() => {
  if (!submitAttempted.value) return {} as Record<string, string>
  const e: Record<string, string> = {}
  if (!introduction.value.trim()) e.introduction = 'Required'
  if (!availability.value) e.availability = 'Please choose your weekly availability'
  if (!primarySkill.value) e.primarySkill = 'Please choose your 1st skill'
  if (!name.value.trim()) e.name = 'Required'
  if (!email.value.trim()) e.email = 'Required'
  else if (!EMAIL_RE.test(email.value.trim())) e.email = 'Please enter a valid email address'
  return e
})

const selectPrimary = (skill: string) => {
  primarySkill.value = skill
  if (secondarySkill.value === skill) secondarySkill.value = ''
}

const toggleStrength = (strength: string) => {
  const index = selectedStrengths.value.indexOf(strength)
  if (index > -1) selectedStrengths.value.splice(index, 1)
  else if (selectedStrengths.value.length < MAX_STRENGTHS) selectedStrengths.value.push(strength)
}

const submitForm = async () => {
  submitAttempted.value = true
  if (Object.keys(errors.value).length) return

  isSubmitting.value = true
  try {
    const airtablePayload = {
      fields: {
        'Bio': introduction.value.trim(),
        'Weekly hours': availability.value, // Single select - string
        'Skill 1': primarySkill.value,
        'Skill 2': secondarySkill.value,
        'Strengths': selectedStrengths.value, // Multi-select - array
        'Name': name.value.trim(),
        'Email': email.value.trim()
      }
    }

    const baseId = import.meta.env.PUBLIC_AIRTABLE_VOLUNTEER_INQUIRY_BASE_ID
    const tableName = import.meta.env.PUBLIC_AIRTABLE_VOLUNTEER_INQUIRY_TABLE_NAME
    const apiKey = import.meta.env.PUBLIC_AIRTABLE_API_ACCESS_KEY_Q226
    const airtableUrl = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`

    const response = await fetch(airtableUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(airtablePayload)
    })

    if (!response.ok) {
      console.error('Airtable submission error:', await response.json())
      alert('There was an error submitting your form. Please try again.')
      return
    }

    isSubmitted.value = true
  } catch (error) {
    console.error('Network error:', error)
    alert('There was an error submitting your form. Please check your connection and try again.')
  } finally {
    isSubmitting.value = false
  }
}

const fieldsetClass = 'p-3 sm:p-4 border border-p4a-body-text rounded-lg min-w-0'
const legendClass = 'px-2 font-semibold text-xl text-p4a-ink'
const inputClass = 'w-full px-3 py-2 rounded-md border border-p4a-muted bg-p4a-card text-p4a-deep focus:outline-none focus:ring-2 focus:ring-p4a-link'
const skillGrid = 'grid grid-cols-[minmax(0,1fr)_3rem_3rem] sm:grid-cols-[minmax(0,1fr)_4rem_4rem] gap-2 items-center'
</script>

<template>
  <div class="w-full">
    <div v-if="isSubmitted" class="text-center py-12">
      <h2 class="text-3xl font-bold text-p4a-ink mb-4">Thank you!</h2>
      <p class="text-lg">We've received your inquiry and will be in touch soon.</p>
    </div>

    <form
      v-else
      novalidate
      class="mt-6 grid gap-6 lg:grid-cols-2 sm:p-6 sm:bg-p4a-surface sm:rounded-xl sm:shadow-lg"
      @submit.prevent="submitForm"
    >
      <!-- About you -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Tell us about yourself</legend>
        <textarea
          id="volunteer-introduction"
          v-model="introduction"
          rows="7"
          :class="[inputClass, 'resize-y']"
          :aria-invalid="!!errors.introduction"
        />
        <p v-if="errors.introduction" class="text-sm text-p4a-danger mt-1">{{ errors.introduction }}</p>
      </fieldset>

      <!-- Weekly availability -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Weekly availability</legend>
        <p class="text-sm mb-4">How much time can you realistically contribute per week?</p>
        <div class="space-y-2">
          <label v-for="option in availabilityOptions" :key="option" class="flex items-center cursor-pointer">
            <input type="radio" name="availability" v-model="availability" :value="option" class="w-5 h-5 mr-3" />
            <span class="text-p4a-subtle">{{ option }}</span>
          </label>
        </div>
        <p v-if="errors.availability" class="text-sm text-p4a-danger mt-2">{{ errors.availability }}</p>
      </fieldset>

      <!-- Skills -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Tell us what you like to do</legend>
        <p class="text-sm mb-1">Choose your 1st favorite skill and optionally choose your 2nd favorite skill</p>
        <p class="text-sm italic text-p4a-faint mb-4">Most people are flexible in at least one other area.</p>

        <div class="space-y-3">
          <div :class="[skillGrid, 'font-semibold text-sm sm:text-base']">
            <div></div>
            <div class="text-center">First</div>
            <div class="text-center">Second</div>
          </div>
          <div v-for="skill in skills" :key="skill" :class="skillGrid">
            <div>{{ skill }}</div>
            <div class="flex justify-center">
              <input
                type="radio"
                name="primarySkill"
                :value="skill"
                :checked="primarySkill === skill"
                :aria-label="`${skill}: first`"
                class="w-5 h-5"
                @change="selectPrimary(skill)"
              />
            </div>
            <div class="flex justify-center">
              <input
                type="radio"
                name="secondarySkill"
                :value="skill"
                v-model="secondarySkill"
                :disabled="primarySkill === skill"
                :aria-label="`${skill}: second`"
                class="w-5 h-5 disabled:opacity-30"
              />
            </div>
          </div>
          <div v-if="secondarySkill" :class="skillGrid">
            <div></div>
            <div></div>
            <div class="flex justify-center">
              <button type="button" class="text-p4a-link hover:text-p4a-ink text-sm" @click="secondarySkill = ''">Remove</button>
            </div>
          </div>
        </div>
        <p v-if="errors.primarySkill" class="text-sm text-p4a-danger mt-2">{{ errors.primarySkill }}</p>
      </fieldset>

      <!-- Strengths -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Tell us your strengths</legend>
        <p class="text-sm mb-4">Select up to {{ MAX_STRENGTHS }} strengths that describe how you naturally show up</p>
        <div class="flex flex-wrap gap-2 mb-3">
          <button
            v-for="strength in strengths"
            :key="strength"
            type="button"
            :aria-pressed="selectedStrengths.includes(strength)"
            :disabled="!selectedStrengths.includes(strength) && selectedStrengths.length >= MAX_STRENGTHS"
            :class="[
              'px-4 py-2 rounded-full text-sm font-medium transition-colors border',
              selectedStrengths.includes(strength)
                ? 'bg-p4a-body-text text-white border-p4a-link'
                : 'bg-p4a-muted text-white border-p4a-muted hover:bg-p4a-accent hover:border-p4a-accent',
              (!selectedStrengths.includes(strength) && selectedStrengths.length >= MAX_STRENGTHS)
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer'
            ]"
            @click="toggleStrength(strength)"
          >
            {{ strength }}
          </button>
        </div>
        <p class="text-sm">Selected: {{ selectedStrengths.length }}/{{ MAX_STRENGTHS }}</p>
      </fieldset>

      <!-- Name -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Full name</legend>
        <input id="volunteer-name" v-model="name" type="text" autocomplete="name" :class="inputClass" :aria-invalid="!!errors.name" />
        <p v-if="errors.name" class="text-sm text-p4a-danger mt-1">{{ errors.name }}</p>
      </fieldset>

      <!-- Email -->
      <fieldset :class="fieldsetClass">
        <legend :class="legendClass">Email address</legend>
        <input id="volunteer-email" v-model="email" type="email" autocomplete="email" :class="inputClass" :aria-invalid="!!errors.email" />
        <p v-if="errors.email" class="text-sm text-p4a-danger mt-1">{{ errors.email }}</p>
      </fieldset>

      <div class="lg:col-span-2 flex items-center justify-between gap-3">
        <p class="text-sm text-p4a-faint">
          <span v-if="Object.keys(errors).length" class="text-p4a-danger">Please fix the fields marked above.</span>
          <span v-else>All entries are required except 2nd skill and strengths</span>
        </p>
        <button
          type="submit"
          :disabled="isSubmitting"
          class="px-6 py-2 bg-p4a-link text-white rounded-md hover:bg-p4a-ink transition-colors font-semibold disabled:opacity-50"
        >
          {{ isSubmitting ? 'Submitting…' : 'Submit your application' }}
        </button>
      </div>
    </form>
  </div>
</template>
