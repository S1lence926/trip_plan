import { describe, it, expect } from 'vitest';
import { dayScore, weatherLabel } from './weekend.js';

describe('dayScore', () => {
  it('идеальная погода даёт максимальный балл', () => {
    expect(dayScore({ temp: 22, precipProbability: 5, sunshineHours: 10, windSpeed: 5 })).toBe(8);
  });
  it('холод и дождь понижают балл', () => {
    expect(dayScore({ temp: 2, precipProbability: 80, sunshineHours: 1, windSpeed: 25 })).toBe(0);
  });
  it('частичные данные считаются по тем, что есть', () => {
    expect(dayScore({ temp: 20 })).toBe(3);
    expect(dayScore({ precipProbability: 5 })).toBe(2);
    expect(dayScore({ sunshineHours: 9 })).toBe(2);
    expect(dayScore({ windSpeed: 5 })).toBe(1);
  });
  it('объект без данных — 0', () => {
    expect(dayScore({})).toBe(0);
    expect(dayScore(null)).toBe(0);
    expect(dayScore(undefined)).toBe(0);
  });
  it('жаркая погода не даёт бонуса температуры', () => {
    expect(dayScore({ temp: 35 })).toBe(0);
  });
});

describe('weatherLabel', () => {
  it('переводит балл в метку', () => {
    expect(weatherLabel(8)).toBe('Отличная');
    expect(weatherLabel(6)).toBe('Хорошая');
    expect(weatherLabel(4)).toBe('Прохладная');
    expect(weatherLabel(1)).toBe('Неблагоприятная');
  });
});
