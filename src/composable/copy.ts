// eslint-disable-next-line no-restricted-imports
import { useClipboard } from '@vueuse/core';
import { useMessage } from 'naive-ui';
import type { MaybeRefOrGetter } from 'vue';

export function useCopy({ source, text = 'Copied to the clipboard', createToast = true }: { source?: MaybeRefOrGetter<string>; text?: string; createToast?: boolean } = {}) {
  const { copy, copied, ...rest } = useClipboard({
    source,
    legacy: true,
  });

  const message = useMessage();

  return {
    ...rest,
    isJustCopied: copied,
    async copy(content?: string, { notificationMessage }: { notificationMessage?: string } = {}) {
      try {
        if (typeof content === 'string') {
          await copy(content);
        }
        else if (source !== undefined) {
          await copy();
        }
        else {
          await copy('');
        }

        if (createToast) {
          if (copied.value) {
            message.success(notificationMessage ?? text);
          }
          else {
            message.error('Unable to copy to clipboard');
          }
        }
      }
      catch (_) {
        if (createToast) {
          message.error('Unable to copy to clipboard');
        }
      }
    },
  };
}
