interface RegExpGroupIndices {
  [name: string]: [number, number] | undefined
}
interface RegExpIndices extends Array<[number, number] | undefined> {
  groups?: RegExpGroupIndices
}
interface RegExpExecArrayWithIndices extends RegExpExecArray {
  indices?: RegExpIndices
}
export interface GroupCapture {
  name: string
  value: string
  start: number
  end: number
}
export interface RegexMatch {
  index: number
  value: string
  captures: Array<GroupCapture>
  groups: Array<GroupCapture>
}

export const MAX_REGEX_MATCHES = 1000;

export function matchRegex(regex: string, text: string, flags: string, maxMatches = MAX_REGEX_MATCHES): RegexMatch[] {
  if (regex === '') {
    return [];
  }

  const normalizedFlags = flags.includes('d') ? flags : `${flags}d`;
  const re = new RegExp(regex, normalizedFlags);
  const results: RegexMatch[] = [];
  let match = re.exec(text) as RegExpExecArrayWithIndices | null;

  while (match !== null && results.length < maxMatches) {
    const indices = match.indices;
    const captures: Array<GroupCapture> = [];
    Object.entries(match).forEach(([captureName, captureValue]) => {
      if (captureName !== '0' && /^\d+$/.test(captureName) && captureValue !== undefined) {
        const range = indices?.[Number(captureName)];
        captures.push({
          name: captureName,
          value: captureValue,
          start: range ? range[0] : -1,
          end: range ? range[1] : -1,
        });
      }
    });

    const groups: Array<GroupCapture> = [];
    Object.entries(match.groups || {}).forEach(([groupName, groupValue]) => {
      if (groupValue !== undefined) {
        const range = indices?.groups?.[groupName];
        groups.push({
          name: groupName,
          value: groupValue,
          start: range ? range[0] : -1,
          end: range ? range[1] : -1,
        });
      }
    });

    results.push({
      index: match.index,
      value: match[0],
      captures,
      groups,
    });

    if (!re.global && !re.sticky) {
      break;
    }

    if (match[0] === '') {
      if (re.lastIndex >= text.length) {
        break;
      }
      const codePoint = text.codePointAt(re.lastIndex) ?? 0;
      re.lastIndex += codePoint > 0xFFFF ? 2 : 1;
    }

    match = re.exec(text) as RegExpExecArrayWithIndices | null;
  }

  return results;
}
