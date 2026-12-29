<script setup lang="ts">
import { ref, watch } from 'vue'
import client from '@/lib/connection'

export interface UnsplashPhotoItem {
  id: string
  url: string
  thumbUrl: string
  alt: string
  photographer: string
  downloadLocation?: string
}

interface Props {
  open: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', urls: string[]): void
}>()

const query = ref('')
const photos = ref<UnsplashPhotoItem[]>([])
const selectedIds = ref<Set<string>>(new Set())
const isLoading = ref(false)
const errorMessage = ref('')
const hasSearched = ref(false)

const normalizePhoto = (raw: any): UnsplashPhotoItem => ({
  id: raw.id,
  url: raw.urls?.regular ?? raw.urls?.small ?? '',
  thumbUrl: raw.urls?.small ?? raw.urls?.thumb ?? '',
  alt: raw.alt_description ?? raw.description ?? 'Unsplash photo',
  photographer: raw.user?.name ?? 'Unsplash',
  downloadLocation: raw.links?.download_location
})

const searchPhotos = async () => {
  const trimmed = query.value.trim()
  if (!trimmed) return

  isLoading.value = true
  errorMessage.value = ''
  hasSearched.value = true

  try {
    const response = await client().get('/images/unsplash/search', {
      params: { query: trimmed, page: 1, per_page: 12 }
    })
    const rawList = response.data?.data?.results ?? []
    photos.value = rawList.map(normalizePhoto).filter((p: UnsplashPhotoItem) => Boolean(p.url))
  } catch (err: any) {
    errorMessage.value = err?.response?.data?.message ?? 'Failed to search Unsplash photos'
    photos.value = []
  } finally {
    isLoading.value = false
  }
}

const toggleSelect = (photo: UnsplashPhotoItem) => {
  const next = new Set(selectedIds.value)
  if (next.has(photo.id)) {
    next.delete(photo.id)
  } else {
    next.add(photo.id)
  }
  selectedIds.value = next
}

const confirmSelection = async () => {
  const chosen = photos.value.filter((p) => selectedIds.value.has(p.id))
  if (chosen.length === 0) return

  // Trigger Unsplash download tracking via backend proxy
  await Promise.allSettled(
    chosen
      .filter((p) => p.downloadLocation)
      .map((p) =>
        client().post('/images/unsplash/download', {
          downloadLocation: p.downloadLocation
        })
      )
  )

  emit(
    'select',
    chosen.map((p) => p.url)
  )
  selectedIds.value = new Set()
  emit('close')
}

const closeModal = () => {
  selectedIds.value = new Set()
  emit('close')
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      selectedIds.value = new Set()
    }
  }
)
</script>

<template>
  <div
    v-if="props.open"
    data-cy="unsplash-modal"
    class="fixed inset-0 z-100 bg-black/50 flex items-center justify-center p-4"
    @click.self="closeModal"
  >
    <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <div>
          <h3 class="text-lg font-semibold text-slate-800">Search Unsplash</h3>
          <p class="text-xs text-slate-500">
            Photos provided by
            <a
              href="https://unsplash.com"
              target="_blank"
              rel="noopener noreferrer"
              class="underline text-[#3D8AF7]"
              >Unsplash</a
            >
          </p>
        </div>
        <button
          type="button"
          data-cy="unsplash-close-btn"
          @click="closeModal"
          class="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 text-xl"
          aria-label="Close Unsplash picker"
        >
          &times;
        </button>
      </div>

      <!-- Search bar -->
      <div class="px-5 py-3 border-b border-slate-100 flex gap-2">
        <input
          v-model="query"
          type="text"
          data-cy="unsplash-search-input"
          placeholder="Search photos (e.g. fitness, study, nature)..."
          class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3D8AF7]"
          @keyup.enter="searchPhotos"
        />
        <button
          type="button"
          data-cy="unsplash-search-btn"
          :disabled="isLoading || !query.trim()"
          @click="searchPhotos"
          class="btn btn-primary bg-[#3D8AF7] px-4 py-2 text-sm text-white rounded-lg disabled:opacity-50"
        >
          {{ isLoading ? 'Searching...' : 'Search' }}
        </button>
      </div>

      <!-- Results grid -->
      <div class="p-5 overflow-y-auto flex-1">
        <p v-if="errorMessage" class="text-sm text-red-500 text-center py-6">
          {{ errorMessage }}
        </p>
        <p v-else-if="isLoading" class="text-sm text-slate-500 text-center py-8">
          Loading photos...
        </p>
        <p
          v-else-if="hasSearched && photos.length === 0"
          class="text-sm text-slate-500 text-center py-8"
        >
          No photos found for "{{ query }}".
        </p>
        <p v-else-if="!hasSearched" class="text-sm text-slate-400 text-center py-8">
          Enter a keyword above to search free high-resolution photos from Unsplash.
        </p>

        <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-3" data-cy="unsplash-results">
          <div
            v-for="photo in photos"
            :key="photo.id"
            data-cy="unsplash-photo-item"
            @click="toggleSelect(photo)"
            class="relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all"
            :class="
              selectedIds.has(photo.id)
                ? 'border-[#3D8AF7] ring-2 ring-[#3D8AF7]/40'
                : 'border-transparent hover:border-slate-300'
            "
          >
            <img
              :src="photo.thumbUrl"
              :alt="photo.alt"
              class="w-full h-32 object-cover"
              loading="lazy"
            />
            <div
              v-if="selectedIds.has(photo.id)"
              class="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#3D8AF7] text-white flex items-center justify-center text-xs font-bold"
            >
              ✓
            </div>
            <div
              class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1 text-[11px] text-white truncate"
            >
              by {{ photo.photographer }}
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="px-5 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50">
        <span class="text-xs text-slate-500">
          {{ selectedIds.size }} photo{{ selectedIds.size === 1 ? '' : 's' }} selected
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            @click="closeModal"
            class="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            data-cy="unsplash-confirm-btn"
            :disabled="selectedIds.size === 0"
            @click="confirmSelection"
            class="btn btn-primary bg-[#3D8AF7] px-4 py-2 text-sm text-white rounded-lg disabled:opacity-50"
          >
            Add Selected
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
