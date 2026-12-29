<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { getFile } from '@/lib/connection'
import UnsplashPickerModal from '@/modules/main/components/unsplash-picker-modal.vue'

interface IProps {
  previousImages: string[]
}

const props = withDefaults(defineProps<IProps>(), {})
const imageSources = ref<any>([])
const imageObjects = ref<any>([])
const unsplashUrls = ref<string[]>([])
const showUnsplashModal = ref(false)
const prev = ref<any>([])
const emit = defineEmits(['change', 'remove', 'change-urls'])

const onFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files
  const objects = (files ? Array.from(files) : [])
    .map((file: File) => {
      if (file && file.type.startsWith('image/')) {
        return URL.createObjectURL(file)
      }
      return null
    })
    .filter((f) => !!f)

  imageSources.value.push(...objects)
  imageObjects.value.push(...(files ? Array.from(files) : []))
  emit('change', imageObjects.value)
}

const onUnsplashSelect = (urls: string[]) => {
  unsplashUrls.value.push(...urls)
  emit('change-urls', [...unsplashUrls.value])
}

const onRemove = (type: string, index: number) => {
  if (type === 'current') {
    const obj = imageSources.value[index]
    URL.revokeObjectURL(obj)
    imageSources.value.splice(index, 1)
    imageObjects.value.splice(index, 1)
    emit('change', imageObjects.value)
  } else if (type === 'unsplash') {
    unsplashUrls.value.splice(index, 1)
    emit('change-urls', [...unsplashUrls.value])
  } else if (type === 'previous') {
    const val = prev.value[index]
    prev.value.splice(index, 1)
    emit('remove', val)
  }
}

onMounted(() => {
  prev.value = Array.isArray(props.previousImages) ? props.previousImages : []
})
watch(
  () => props.previousImages,
  (val) => {
    prev.value = Array.isArray(val) ? val : []
  }
)
</script>
<template>
  <div class="mb-8">
    <div class="flex flex-wrap items-center gap-2 mb-2">
      <label class="btn btn-primary bg-[#3D8AF7]">
        <input
          type="file"
          @change="onFileChange"
          multiple
          class="pointer-events-none absolute opacity-0"
        />
        <div class="flex items-center space-x-2">
          <i class="block i-far-arrow-up-from-bracket"></i>
          <span>Choose File</span>
        </div>
      </label>
      <button
        type="button"
        data-cy="open-unsplash-btn"
        @click="showUnsplashModal = true"
        class="btn btn-outline border border-[#3D8AF7] text-[#3D8AF7] hover:bg-[#3D8AF7]/10"
      >
        <div class="flex items-center space-x-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="block w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Search Unsplash</span>
        </div>
      </button>
    </div>
    <div class="flex flex-row items-center gap-2 flex-wrap">
      <div class="relative w-fit h-fit" v-for="(image, index) in prev" :key="'prev-' + index">
        <img :src="getFile(image)" class="rounded-lg object-cover w-32 h-32" />
        <button
          type="button"
          @click="() => onRemove('previous', index)"
          class="absolute top-1 right-1 block w-6 h-6 rounded-lg bg-red-500 text-white font-medium text-lg flex items-center justify-center"
        >
          &times;
        </button>
      </div>
      <div class="relative w-fit h-fit" v-for="(image, index) in imageSources" :key="'file-' + index">
        <img :src="image" class="rounded-lg object-cover w-32 h-32" />
        <button
          type="button"
          @click="() => onRemove('current', index)"
          class="absolute top-1 right-1 block w-6 h-6 rounded-lg bg-red-500 text-white font-medium text-lg flex items-center justify-center"
        >
          &times;
        </button>
      </div>
      <div
        class="relative w-fit h-fit"
        v-for="(url, index) in unsplashUrls"
        :key="'unsplash-' + index"
        data-cy="unsplash-preview"
      >
        <img :src="url" class="rounded-lg object-cover w-32 h-32" alt="Unsplash photo preview" />
        <button
          type="button"
          @click="() => onRemove('unsplash', index)"
          class="absolute top-1 right-1 block w-6 h-6 rounded-lg bg-red-500 text-white font-medium text-lg flex items-center justify-center"
        >
          &times;
        </button>
      </div>
    </div>

    <UnsplashPickerModal
      :open="showUnsplashModal"
      @close="showUnsplashModal = false"
      @select="onUnsplashSelect"
    />
  </div>
</template>
