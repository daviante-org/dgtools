import { describe, expect, it } from 'vitest';
import { evaluateMathExpression } from './math-evaluator.service';

describe('math-evaluator service', () => {
  it('evaluates valid mathematical expressions', () => {
    expect(evaluateMathExpression('')).toBe('');
    expect(evaluateMathExpression('2 + 3 * 4')).toBe('14');
    expect(evaluateMathExpression('sqrt(16)')).toBe('4');
  });

  it('disables dangerous mathjs functions', () => {
    expect(() => evaluateMathExpression('import({ a: 1 })')).toThrow();
    expect(() => evaluateMathExpression('createUnit("foo")')).toThrow();
    expect(() => evaluateMathExpression('evaluate("1+1")')).toThrow();
    expect(() => evaluateMathExpression('parse("1+1")')).toThrow();
    expect(() => evaluateMathExpression('simplify("2*x")')).toThrow();
    expect(() => evaluateMathExpression('derivative("x^2", "x")')).toThrow();
    expect(() => evaluateMathExpression('compile("1+1")')).toThrow();
  });

  it('caps expression length and blocks large matrix/range allocations', () => {
    expect(() => evaluateMathExpression('1+'.repeat(501))).toThrow();
    expect(() => evaluateMathExpression('ones(1001)')).toThrow();
    expect(() => evaluateMathExpression('zeros(1001)')).toThrow();
    expect(() => evaluateMathExpression('identity(1001)')).toThrow();
    expect(() => evaluateMathExpression('range(1, 1001)')).toThrow();
    expect(() => evaluateMathExpression('1:10005')).toThrow();
    expect(() => evaluateMathExpression('0:0.00001:1')).toThrow();
  });

  it('formats function references cleanly instead of dumping JS source', () => {
    expect(evaluateMathExpression('sin')).toBe('[Function]');
    expect(evaluateMathExpression('f(x) = x^2')).toBe('[Function]');
  });
});
