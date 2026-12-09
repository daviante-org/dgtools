import _ from 'lodash';
import type { ConvertOptions } from './list-converter.types';
import { byOrder } from '@/utils/array';

export { convert };

function whenever<T, R>(condition: boolean, fn: (value: T) => R) {
  return (value: T) =>
    condition ? fn(value) : value;
}

function convert(list: string, options: ConvertOptions): string {
  const lineBreak = options.keepLineBreaks ? '\n' : '';

  return _.chain(list)
    .thru(whenever(options.lowerCase, text => text.toLowerCase()))
    .split(/\r?\n/)
    .map(whenever(options.trimItems, _.trim))
    .without('')
    .thru(whenever(options.removeDuplicates, _.uniq))
    .thru(whenever(!_.isNil(options.sortList), parts => [...parts].sort(byOrder({ order: options.sortList }))))
    .thru(whenever(options.reverseList, parts => [...parts].reverse()))
    .map(p => options.itemPrefix + p + options.itemSuffix)
    .join(options.separator + lineBreak)
    .thru(text => [options.listPrefix, text, options.listSuffix].join(lineBreak))
    .value();
}
