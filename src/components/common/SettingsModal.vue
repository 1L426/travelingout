<script setup lang="ts">
import { XIcon } from '@/components/icons'

defineProps<{
  visible: boolean
  title: string
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="visible"
        class="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-0 md:p-6"
        @mousedown.self="emit('close')"
      >
        <div
          class="bg-surface w-full max-w-2xl shadow-2xl max-h-[92vh] md:max-h-[88vh] flex flex-col ed-anim-fade-up"
          @mousedown.stop
        >
          <!-- 头部 -->
          <div class="flex items-center justify-between px-6 md:px-10 py-6 border-b border-rule">
            <div>
              <p class="ed-eyebrow" style="--before-width: 0;">编辑式控制面板</p>
              <h3 class="font-display text-[28px] text-ink leading-none mt-2">{{ title }}</h3>
            </div>
            <button
              @click="emit('close')"
              class="w-9 h-9 text-ink-3 hover:text-ink transition-colors flex items-center justify-center"
              title="关闭"
            >
              <XIcon :size="18" />
            </button>
          </div>

          <!-- 内容 -->
          <div class="flex-1 overflow-y-auto px-6 md:px-10 py-8 ed-scroll">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 200ms ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
