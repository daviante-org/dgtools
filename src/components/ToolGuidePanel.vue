<script setup lang="ts">
import {
  IconBook2,
  IconBulb,
  IconChevronDown,
  IconChevronUp,
  IconLock,
  IconShieldCheck,
} from '@tabler/icons-vue';
import { type ToolGuide, getToolGuide } from '@/data/tool-guides';
import { isSensitiveToolPath } from '@/services/api';

const props = defineProps<{
  toolPath: string
  toolTitle: string
}>();

const isExpanded = ref(true);
const guide = ref<ToolGuide | null>(null);

const isSensitive = computed(() => isSensitiveToolPath(props.toolPath));

watch(
  () => props.toolPath,
  async (path) => {
    guide.value = await getToolGuide(path);
  },
  { immediate: true },
);
</script>

<template>
  <section v-if="guide" class="tool-guide-panel" :aria-label="`How to use ${toolTitle}`">
    <div class="guide-header">
      <button
        type="button"
        class="guide-toggle"
        :aria-expanded="isExpanded"
        @click="isExpanded = !isExpanded"
      >
        <n-icon size="16" :component="IconBook2" class="guide-icon" />
        <span class="guide-title">How to use {{ toolTitle }}</span>
        <n-icon size="15" :component="isExpanded ? IconChevronUp : IconChevronDown" class="chevron-icon" />
      </button>

      <div class="guide-badges">
        <span class="meta-pill">
          <n-icon size="12" :component="IconShieldCheck" />
          Runs locally
        </span>
        <span v-if="isSensitive" class="meta-pill meta-pill--sensitive">
          <n-icon size="12" :component="IconLock" />
          Inputs never stored
        </span>
      </div>
    </div>

    <div v-if="isExpanded" class="guide-body">
      <p class="guide-summary">
        {{ guide.summary }}
      </p>

      <div class="guide-grid" :class="{ 'single-col': !guide.tips?.length && !guide.example }">
        <div class="guide-col">
          <h3 class="col-heading">
            Steps
          </h3>
          <ol class="steps-list">
            <li v-for="(step, idx) in guide.steps" :key="idx" class="step-item">
              <span class="step-num">{{ idx + 1 }}</span>
              <span class="step-text">{{ step }}</span>
            </li>
          </ol>
        </div>

        <div v-if="guide.tips?.length || guide.example" class="guide-col">
          <div v-if="guide.tips?.length" class="sub-block">
            <h3 class="col-heading">
              <n-icon size="14" :component="IconBulb" />
              Notes &amp; tips
            </h3>
            <ul class="tips-list">
              <li v-for="(tip, idx) in guide.tips" :key="idx" class="tip-item">
                {{ tip }}
              </li>
            </ul>
          </div>

          <div v-if="guide.example" class="sub-block">
            <h3 class="col-heading">
              Example
            </h3>
            <div class="example-box">
              <div class="example-row">
                <span class="example-label">Input</span>
                <code class="example-code">{{ guide.example.input }}</code>
              </div>
              <div class="example-row">
                <span class="example-label">Output</span>
                <code class="example-code">{{ guide.example.output }}</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="less" scoped>
.tool-guide-panel {
  width: 100%;
  margin-top: 20px;
  border-radius: 12px;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
  overflow: hidden;
}

.guide-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  background-color: var(--et-surface-2);
  border-bottom: 1px solid var(--et-border);
}

.guide-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  color: var(--et-text-1);
  font-family: inherit;
}

.guide-icon {
  color: var(--et-primary);
}

.guide-title {
  font-size: 13.5px;
  font-weight: 600;
}

.chevron-icon {
  color: var(--et-text-3);
}

.guide-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
}

.meta-pill--sensitive {
  color: var(--et-text-2);
}

.guide-body {
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.guide-summary {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--et-text-2);
}

.guide-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 20px;

  &.single-col {
    grid-template-columns: 1fr;
  }

  @media (max-width: 780px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}

.guide-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.sub-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.col-heading {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--et-text-3);
}

.steps-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--et-text-1);
}

.step-num {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
}

.step-text {
  min-width: 0;
}

.tips-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.tip-item {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--et-text-2);
}

.example-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--et-canvas);
  border: 1px solid var(--et-border);
}

.example-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;

  @media (max-width: 520px) {
    flex-direction: column;
    gap: 2px;
  }
}

.example-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--et-text-3);
  width: 48px;
  flex-shrink: 0;
}

.example-code {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--et-text-1);
  word-break: break-all;
}
</style>
