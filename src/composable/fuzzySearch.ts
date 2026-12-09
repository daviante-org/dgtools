import { type MaybeRefOrGetter, toValue } from '@vueuse/core';
import Fuse from 'fuse.js';
import { computed } from 'vue';

export { useFuzzySearch };

function useFuzzySearch<Data>({
  search,
  data,
  options = {},
}: {
  search: MaybeRefOrGetter<string>
  data: MaybeRefOrGetter<Data[]>
  options?: Fuse.IFuseOptions<Data> & { filterEmpty?: boolean }
}) {
  const filterEmpty = options.filterEmpty ?? true;
  const fuse = computed(() => new Fuse(toValue(data), options));

  const searchResult = computed<Data[]>(() => {
    const query = toValue(search);
    const items = toValue(data);

    if (!filterEmpty && query === '') {
      return items;
    }

    return fuse.value.search(query).map(({ item }) => item);
  });

  return { searchResult };
}
