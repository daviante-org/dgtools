<script setup lang="ts">
import { codesByCategories } from './http-status-codes.constants';
import { useFuzzySearch } from '@/composable/fuzzySearch';

const search = ref('');

const { searchResult } = useFuzzySearch({
  search,
  data: codesByCategories.flatMap(({ codes, category }) => codes.map(code => ({ ...code, category }))),
  options: {
    keys: [{ name: 'code', weight: 3 }, { name: 'name', weight: 2 }, 'description', 'category'],
  },
});

const CATEGORY_META: Record<string, { prefix: string; title: string; tone: string }> = {
  '1xx informational response': { prefix: '1xx', title: 'Informational', tone: 'status-1xx' },
  '2xx success': { prefix: '2xx', title: 'Success', tone: 'status-2xx' },
  '3xx redirection': { prefix: '3xx', title: 'Redirection', tone: 'status-3xx' },
  '4xx client error': { prefix: '4xx', title: 'Client Error', tone: 'status-4xx' },
  '5xx server error': { prefix: '5xx', title: 'Server Error', tone: 'status-5xx' },
};

const codesByCategoryFiltered = computed(() => {
  if (!search.value.trim()) {
    return codesByCategories.map(({ category, codes }) => {
      const meta = CATEGORY_META[category];
      return {
        key: category,
        prefix: meta?.prefix ?? '',
        title: meta?.title ?? category,
        tone: meta?.tone ?? '',
        codes,
      };
    });
  }

  return [
    {
      key: 'search-results',
      prefix: '',
      title: 'Search results',
      tone: '',
      codes: searchResult.value,
    },
  ];
});

function getStatusTone(code: number) {
  const family = Math.floor(code / 100);
  if (family >= 1 && family <= 5) {
    return `status-${family}xx`;
  }
  return 'status-1xx';
}
</script>

<template>
  <div class="http-status-codes">
    <div class="search-bar">
      <c-input-text
        v-model:value="search"
        placeholder="Search status code, name, or description..."

        raw-text clearable
      >
        <template #prefix>
          <icon-mdi-magnify class="search-icon" op-50 />
        </template>
      </c-input-text>
    </div>

    <section v-for="{ key, prefix, title, tone, codes } of codesByCategoryFiltered" :key="key" class="status-section">
      <div class="category-header">
        <span v-if="prefix" class="category-prefix" :class="tone">
          {{ prefix }}
        </span>
        <h2 class="category-title">
          {{ title }}
        </h2>
        <span class="count-pill">
          {{ codes.length }}
        </span>
      </div>

      <div v-if="codes.length > 0" class="status-grid">
        <c-card v-for="{ code, description, name, type } of codes" :key="code" class="status-card">
          <div class="status-card-header">
            <span class="status-badge" :class="getStatusTone(code)">
              {{ code }}
            </span>
            <span class="status-name">
              {{ name }}
            </span>
            <span v-if="type !== 'HTTP'" class="protocol-pill">
              {{ type }}
            </span>
          </div>
          <p class="status-description">
            {{ description }}
          </p>
        </c-card>
      </div>

      <c-card v-else class="empty-state">
        No status codes match "{{ search }}".
      </c-card>
    </section>
  </div>
</template>

<style lang="less" scoped>
.http-status-codes {
  width: 100%;
  max-width: 100% !important;
  display: flex;
  flex-direction: column;
  gap: 24px;

  --status-1xx-bg: rgba(37, 99, 235, 0.1);
  --status-1xx-fg: #1d4ed8;
  --status-1xx-border: rgba(37, 99, 235, 0.24);

  --status-2xx-bg: rgba(22, 163, 74, 0.1);
  --status-2xx-fg: #15803d;
  --status-2xx-border: rgba(22, 163, 74, 0.24);

  --status-3xx-bg: rgba(147, 51, 234, 0.1);
  --status-3xx-fg: #7e22ce;
  --status-3xx-border: rgba(147, 51, 234, 0.24);

  --status-4xx-bg: rgba(217, 119, 6, 0.1);
  --status-4xx-fg: #b45309;
  --status-4xx-border: rgba(217, 119, 6, 0.26);

  --status-5xx-bg: rgba(220, 38, 38, 0.1);
  --status-5xx-fg: #b91c1c;
  --status-5xx-border: rgba(220, 38, 38, 0.24);
}

:global(html.dark) .http-status-codes {
  --status-1xx-bg: rgba(88, 166, 255, 0.14);
  --status-1xx-fg: #79c0ff;
  --status-1xx-border: rgba(88, 166, 255, 0.28);

  --status-2xx-bg: rgba(126, 231, 135, 0.12);
  --status-2xx-fg: #7ee787;
  --status-2xx-border: rgba(126, 231, 135, 0.26);

  --status-3xx-bg: rgba(188, 140, 255, 0.14);
  --status-3xx-fg: #d2a8ff;
  --status-3xx-border: rgba(188, 140, 255, 0.28);

  --status-4xx-bg: rgba(245, 158, 11, 0.14);
  --status-4xx-fg: #fbbf24;
  --status-4xx-border: rgba(245, 158, 11, 0.28);

  --status-5xx-bg: rgba(248, 113, 113, 0.14);
  --status-5xx-fg: #fca5a5;
  --status-5xx-border: rgba(248, 113, 113, 0.28);
}

.search-bar {
  max-width: 520px;
}

.search-icon {
  flex-shrink: 0;
  margin-right: 8px;
  font-size: 18px;
  color: var(--et-text-2);
}

.status-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.category-prefix {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  line-height: 1.4;
}

.category-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--et-text-1);
}

.count-pill {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  padding: 1px 8px;
  border-radius: 999px;
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border-subtle);
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.status-card {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-card-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.status-badge {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  line-height: 1.4;
  flex-shrink: 0;
}

.status-1xx {
  background-color: var(--status-1xx-bg);
  color: var(--status-1xx-fg);
  border-color: var(--status-1xx-border);
}

.status-2xx {
  background-color: var(--status-2xx-bg);
  color: var(--status-2xx-fg);
  border-color: var(--status-2xx-border);
}

.status-3xx {
  background-color: var(--status-3xx-bg);
  color: var(--status-3xx-fg);
  border-color: var(--status-3xx-border);
}

.status-4xx {
  background-color: var(--status-4xx-bg);
  color: var(--status-4xx-fg);
  border-color: var(--status-4xx-border);
}

.status-5xx {
  background-color: var(--status-5xx-bg);
  color: var(--status-5xx-fg);
  border-color: var(--status-5xx-border);
}

.status-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--et-text-1);
  line-height: 1.3;
}

.protocol-pill {
  margin-left: auto;
  font-size: 11px;
  font-weight: 500;
  padding: 1px 7px;
  border-radius: 999px;
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border-subtle);
}

.status-description {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--et-text-3);
}

.empty-state {
  text-align: center;
  color: var(--et-text-3);
  font-size: 14px;
}
</style>
