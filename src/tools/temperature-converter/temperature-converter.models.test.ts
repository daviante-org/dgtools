import { describe, expect, it } from 'vitest';
import {
  convertCelsiusToKelvin,
  convertDelisleToKelvin,
  convertFahrenheitToKelvin,
  convertKelvinToCelsius,
  convertKelvinToDelisle,
  convertKelvinToFahrenheit,
  convertKelvinToNewton,
  convertKelvinToRankine,
  convertKelvinToReaumur,
  convertKelvinToRomer,
  convertNewtonToKelvin,
  convertRankineToKelvin,
  convertReaumurToKelvin,
  convertRomerToKelvin,
} from './temperature-converter.models';

const round2 = (n: number) => Math.round(n * 100) / 100;

describe('temperature-converter models', () => {
  it('converts freezing and boiling points of water accurately without Math.floor drift', () => {
    expect(round2(convertKelvinToFahrenheit(convertCelsiusToKelvin(0)))).toBe(32);
    expect(round2(convertKelvinToFahrenheit(convertCelsiusToKelvin(100)))).toBe(212);
    expect(round2(convertKelvinToCelsius(convertFahrenheitToKelvin(32)))).toBe(0);
    expect(round2(convertKelvinToCelsius(convertFahrenheitToKelvin(212)))).toBe(100);
    expect(round2(convertKelvinToFahrenheit(convertCelsiusToKelvin(-40)))).toBe(-40);
  });

  it('converts absolute zero (0 K) across all scales', () => {
    expect(round2(convertKelvinToCelsius(0))).toBe(-273.15);
    expect(round2(convertKelvinToFahrenheit(0))).toBe(-459.67);
    expect(round2(convertKelvinToRankine(0))).toBe(0);
    expect(convertKelvinToDelisle(0)).toBeCloseTo(559.725, 3);
    expect(round2(convertKelvinToNewton(0))).toBe(-90.14);
    expect(round2(convertKelvinToReaumur(0))).toBe(-218.52);
    expect(round2(convertKelvinToRomer(0))).toBe(-135.9);
  });

  it('round-trips all 8 temperature scales through Kelvin', () => {
    expect(round2(convertKelvinToRankine(convertRankineToKelvin(491.67)))).toBe(491.67);
    expect(round2(convertKelvinToDelisle(convertDelisleToKelvin(150)))).toBe(150);
    expect(round2(convertKelvinToNewton(convertNewtonToKelvin(33)))).toBe(33);
    expect(round2(convertKelvinToReaumur(convertReaumurToKelvin(80)))).toBe(80);
    expect(round2(convertKelvinToRomer(convertRomerToKelvin(60)))).toBe(60);
  });
});
