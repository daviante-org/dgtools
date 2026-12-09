<script setup lang="ts">
import { type FormatOptionsWithLanguage, format as formatSQL } from 'sql-formatter';
import { useStyleStore } from '@/stores/style.store';
import type { UseValidationRule } from '@/composable/validation';
import { withDefaultOnError } from '@/utils/defaults';

const styleStore = useStyleStore();
const config = reactive<FormatOptionsWithLanguage>({
  keywordCase: 'upper',
  useTabs: false,
  language: 'sql',
  indentStyle: 'standard',
  tabulateAlias: true,
});

function transformer(value: string) {
  return withDefaultOnError(() => formatSQL(value, config), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (value: string) => {
      if (value.trim() === '') {
        return true;
      }
      try {
        formatSQL(value, config);
        return true;
      }
      catch (_) {
        return false;
      }
    },
    message: 'Invalid SQL query.',
  },
];
</script>

<template>
  <div class="options-bar" :class="{ 'flex-col': styleStore.isSmallScreen }">
    <c-select
      v-model:value="config.language"
      flex-1
      label="Dialect"
      :options="[
        { label: 'GCP BigQuery', value: 'bigquery' },
        { label: 'IBM DB2', value: 'db2' },
        { label: 'Apache Hive', value: 'hive' },
        { label: 'MariaDB', value: 'mariadb' },
        { label: 'MySQL', value: 'mysql' },
        { label: 'Couchbase N1QL', value: 'n1ql' },
        { label: 'Oracle PL/SQL', value: 'plsql' },
        { label: 'PostgreSQL', value: 'postgresql' },
        { label: 'Amazon Redshift', value: 'redshift' },
        { label: 'Spark', value: 'spark' },
        { label: 'Standard SQL', value: 'sql' },
        { label: 'sqlite', value: 'sqlite' },
        { label: 'SQL Server Transact-SQL', value: 'tsql' },
      ]"
    />
    <c-select
      v-model:value="config.keywordCase"
      label="Keyword case"
      flex-1
      :options="[
        { label: 'UPPERCASE', value: 'upper' },
        { label: 'lowercase', value: 'lower' },
        { label: 'Preserve', value: 'preserve' },
      ]"
    />
    <c-select
      v-model:value="config.indentStyle"
      label="Indent style"
      flex-1
      :options="[
        { label: 'Standard', value: 'standard' },
        { label: 'Tabular left', value: 'tabularLeft' },
        { label: 'Tabular right', value: 'tabularRight' },
      ]"
    />
  </div>

  <format-transformer
    input-label="Your SQL query"
    input-placeholder="Put your SQL query here..."
    input-default=""
    output-label="Formatted SQL"
    output-language="sql"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>

<style lang="less" scoped>
.options-bar {
  flex: 1 1 100% !important;
  width: 100%;
  display: flex;
  gap: 12px;
}
</style>
