import _ from 'lodash';
import { type PropType, defineComponent } from 'vue';
import type { ArrayDifference, Difference, ObjectDifference } from '../json-diff.types';
import { useCopy } from '@/composable/copy';

type CopyCallback = (val: string) => void;

export const DiffRootViewer = defineComponent({
  props: {
    diff: {
      type: Object as PropType<Difference>,
      required: true,
    },
  },
  setup(props) {
    const { copy } = useCopy();

    return () => (
      <div class={'diffs-viewer'}>
        <ul>{renderDiff({ diff: props.diff, showKeys: false, copy: val => copy(val) })}</ul>
      </div>
    );
  },
});

function renderDiff({
  diff,
  showKeys = true,
  copy,
}: {
  diff: Difference
  showKeys?: boolean
  copy: CopyCallback
}) {
  const { type, status } = diff;

  if (status === 'updated') {
    return ComparisonViewer({ diff, showKeys, copy });
  }

  if (type === 'array') {
    return ChildrenViewer({ diff, showKeys, showChildrenKeys: false, openTag: '[', closeTag: ']', copy });
  }

  if (type === 'object') {
    return ChildrenViewer({ diff, showKeys, openTag: '{', closeTag: '}', copy });
  }

  return LineDiffViewer({ diff, showKeys, copy });
}

function LineDiffViewer({
  diff,
  showKeys,
  copy,
}: {
  diff: Difference
  showKeys?: boolean
  copy: CopyCallback
}) {
  const { value, key, status, oldValue } = diff;
  const valueToDisplay = status === 'removed' ? oldValue : value;

  return (
    <li>
      <span class={[status, 'result']}>
        {showKeys && (
          <>
            <span class={'key'}>{key}</span>
            {': '}
          </>
        )}
        {Value({ value: valueToDisplay, status, copy })}
      </span>
      ,
    </li>
  );
}

function ComparisonViewer({
  diff,
  showKeys,
  copy,
}: {
  diff: Difference
  showKeys?: boolean
  copy: CopyCallback
}) {
  const { value, key, oldValue } = diff;

  return (
    <li class={'updated-line'}>
      {showKeys && (
        <>
          <span class={'key'}>{key}</span>
          {': '}
        </>
      )}
      {Value({ value: oldValue, status: 'removed', copy })}
      {Value({ value, status: 'added', copy })},
    </li>
  );
}

function ChildrenViewer({
  diff,
  openTag,
  closeTag,
  showKeys,
  showChildrenKeys = true,
  copy,
}: {
  diff: ArrayDifference | ObjectDifference
  showKeys: boolean
  showChildrenKeys?: boolean
  openTag: string
  closeTag: string
  copy: CopyCallback
}) {
  const { children, key, status, type } = diff;

  return (
    <li>
      <div class={[type, status]} style={{ display: 'inline-block' }}>
        {showKeys && (
          <>
            <span class={'key'}>{key}</span>
            {': '}
          </>
        )}

        {openTag}
        {children.length > 0 && (
          <ul>{children.map(child => renderDiff({ diff: child, showKeys: showChildrenKeys, copy }))}</ul>
        )}
        {`${closeTag},`}
      </div>
    </li>
  );
}

function formatValue(value: unknown) {
  if (_.isNull(value)) {
    return 'null';
  }

  return JSON.stringify(value) ?? '';
}

function Value({ value, status, copy }: { value: unknown; status: string; copy: CopyCallback }) {
  const formattedValue = formatValue(value);

  return (
    <span class={['value', status]} onClick={() => copy(formattedValue)}>
      {formattedValue}
    </span>
  );
}
