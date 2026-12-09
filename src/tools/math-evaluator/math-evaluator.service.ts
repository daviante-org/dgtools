import { all, create } from 'mathjs';

const MAX_EXPRESSION_LENGTH = 1000;
const MAX_MATRIX_DIMENSION = 1000;
const MAX_RANGE_ARG = 1000;
const MAX_RANGE_ELEMENTS = 10_000;

const math = create(all);
const rawParse = math.parse.bind(math);
const rawOnes = math.ones.bind(math);
const rawZeros = math.zeros.bind(math);
const rawIdentity = math.identity.bind(math);
const rawRange = math.range.bind(math);

function extractNumbers(input: unknown): number[] {
  if (typeof input === 'number') {
    return [input];
  }
  if (typeof input === 'bigint') {
    return [Number(input)];
  }
  if (input && typeof input === 'object' && typeof (input as { valueOf?: () => unknown }).valueOf === 'function') {
    const val = (input as { valueOf: () => unknown }).valueOf();
    if (typeof val === 'number') {
      return [val];
    }
    if (Array.isArray(val)) {
      return val.flatMap(extractNumbers);
    }
  }
  if (Array.isArray(input)) {
    return input.flatMap(extractNumbers);
  }
  return [];
}

function validateMatrixArgs(args: unknown[]) {
  const dims = extractNumbers(args);
  let total = 1;
  for (const d of dims) {
    if (!Number.isFinite(d) || d < 0 || d > MAX_MATRIX_DIMENSION) {
      throw new Error(`Matrix dimension exceeds maximum allowed size (${MAX_MATRIX_DIMENSION})`);
    }
    if (d > 0) {
      total *= d;
      if (total > MAX_RANGE_ELEMENTS * 100) {
        throw new Error('Matrix allocation is too large');
      }
    }
  }
}

function validateRangeBounds(start: number, end: number, step = 1, enforceArgCap = true) {
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step) || step === 0) {
    throw new Error('Invalid range bounds');
  }
  if (enforceArgCap && (Math.abs(start) > MAX_RANGE_ARG || Math.abs(end) > MAX_RANGE_ARG || Math.abs(step) > MAX_RANGE_ARG)) {
    throw new Error(`Range argument exceeds maximum allowed value (${MAX_RANGE_ARG})`);
  }
  const count = Math.floor((end - start) / step) + 1;
  if (count > MAX_RANGE_ELEMENTS) {
    throw new Error(`Range exceeds maximum allowed elements (${MAX_RANGE_ELEMENTS})`);
  }
}

math.import(
  {
    import: () => {
      throw new Error('Function import is disabled');
    },
    createUnit: () => {
      throw new Error('Function createUnit is disabled');
    },
    evaluate: () => {
      throw new Error('Function evaluate is disabled');
    },
    parse: () => {
      throw new Error('Function parse is disabled');
    },
    simplify: () => {
      throw new Error('Function simplify is disabled');
    },
    derivative: () => {
      throw new Error('Function derivative is disabled');
    },
    compile: () => {
      throw new Error('Function compile is disabled');
    },
    ones: (...args: unknown[]) => {
      validateMatrixArgs(args);
      return (rawOnes as (...a: unknown[]) => unknown)(...args);
    },
    zeros: (...args: unknown[]) => {
      validateMatrixArgs(args);
      return (rawZeros as (...a: unknown[]) => unknown)(...args);
    },
    identity: (...args: unknown[]) => {
      validateMatrixArgs(args);
      return (rawIdentity as (...a: unknown[]) => unknown)(...args);
    },
    range: (...args: unknown[]) => {
      if (typeof args[0] === 'string') {
        const parts = args[0].split(':').map(Number);
        if (parts.length === 2) {
          validateRangeBounds(parts[0], parts[1], 1, true);
        }
        else if (parts.length === 3) {
          validateRangeBounds(parts[0], parts[2], parts[1], true);
        }
      }
      else {
        const nums = args.filter(a => typeof a !== 'boolean').flatMap(extractNumbers);
        if (nums.length >= 2) {
          validateRangeBounds(nums[0], nums[1], nums[2] ?? 1, true);
        }
      }
      return (rawRange as (...a: unknown[]) => unknown)(...args);
    },
  },
  { override: true },
);

function formatSingleResult(res: unknown): string {
  if (res === undefined || res === null) {
    return '';
  }
  if (typeof res === 'function') {
    return '[Function]';
  }
  return String(res);
}

function tryEvalNumericNode(node: any, scope: Record<string, unknown>): number | undefined {
  try {
    const val = node.compile().evaluate(scope);
    const nums = extractNumbers(val);
    return nums.length === 1 ? nums[0] : undefined;
  }
  catch {
    return undefined;
  }
}

export function evaluateMathExpression(expression: string): string {
  const trimmed = expression.trim();
  if (trimmed === '') {
    return '';
  }

  if (expression.length > MAX_EXPRESSION_LENGTH) {
    throw new Error(`Expression exceeds maximum length of ${MAX_EXPRESSION_LENGTH} characters`);
  }

  const ast = rawParse(trimmed);
  ast.traverse((node: any) => {
    if (node.isRangeNode) {
      const start = tryEvalNumericNode(node.start, {});
      const end = tryEvalNumericNode(node.end, {});
      const step = node.step ? tryEvalNumericNode(node.step, {}) : 1;
      if (start !== undefined && end !== undefined && step !== undefined) {
        validateRangeBounds(start, end, step, false);
      }
      else {
        // For dynamic variable ranges (e.g. a=1e9; 1:a), rewrite or guard via validateRangeBounds
        const origCompile = node._compile.bind(node);
        node._compile = (mathObj: any, argNames: any) => {
          const fn = origCompile(mathObj, argNames);
          return (scope: any, args: any, context: any) => {
            const sNums = extractNumbers(node.start.compile().evaluate(scope));
            const eNums = extractNumbers(node.end.compile().evaluate(scope));
            const stNums = node.step ? extractNumbers(node.step.compile().evaluate(scope)) : [1];
            if (sNums.length === 1 && eNums.length === 1 && stNums.length === 1) {
              validateRangeBounds(sNums[0], eNums[0], stNums[0], false);
            }
            return fn(scope, args, context);
          };
        };
      }
    }
  });

  const res = ast.compile().evaluate({});

  if (res && typeof res === 'object' && Array.isArray((res as { entries?: unknown[] }).entries)) {
    return (res as { entries: unknown[] }).entries
      .filter(entry => entry !== undefined)
      .map(formatSingleResult)
      .join('\n');
  }

  return formatSingleResult(res);
}
