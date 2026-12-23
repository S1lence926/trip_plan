import { describe, it, expect } from 'vitest';
import { buildGraph, shortestPath } from './borders.js';

const countries = [
  { cca3: 'KAZ', borders: ['RUS', 'CHN', 'KGZ', 'UZB'] },
  { cca3: 'RUS', borders: ['KAZ', 'GEO', 'AZE', 'FIN', 'EST', 'LVA', 'LTU', 'POL', 'BLR', 'UKR'] },
  { cca3: 'POL', borders: ['DEU', 'CZE', 'SVK', 'UKR', 'BLR', 'LTU', 'RUS'] },
  { cca3: 'DEU', borders: ['POL', 'CZE', 'AUT', 'CHE', 'FRA', 'LUX', 'BEL', 'NLD', 'DNK'] },
  { cca3: 'FRA', borders: ['ESP', 'AND', 'MCO', 'ITA', 'CHE', 'DEU', 'LUX', 'BEL'] },
  { cca3: 'GEO', borders: ['RUS', 'TUR', 'ARM', 'AZE'] },
  { cca3: 'ISL', borders: [] },
];

describe('buildGraph', () => {
  it('создаёт смежности только по существующим странам', () => {
    const g = buildGraph(countries);
    expect(g.get('KAZ').has('RUS')).toBe(true);
    expect(g.get('KAZ').has('MNG')).toBe(false);
  });
});

describe('shortestPath', () => {
  it('возвращает путь от одной страны к другой', () => {
    expect(shortestPath('KAZ', 'DEU', countries)).toEqual([
      'KAZ', 'RUS', 'POL', 'DEU',
    ]);
  });
  it('одна и та же страна — путь из одного элемента', () => {
    expect(shortestPath('FRA', 'FRA', countries)).toEqual(['FRA']);
  });
  it('неизвестная страна — null', () => {
    expect(shortestPath('XXX', 'FRA', countries)).toBeNull();
    expect(shortestPath('FRA', 'XXX', countries)).toBeNull();
  });
  it('нет сухопутного пути — null', () => {
    expect(shortestPath('ISL', 'FRA', countries)).toBeNull();
  });
  it('путь отсутствует при пустом графе', () => {
    expect(shortestPath('KAZ', 'DEU', [])).toBeNull();
  });
  it('аргументы без страны — null', () => {
    expect(shortestPath(null, 'FRA', countries)).toBeNull();
    expect(shortestPath('FRA', null, countries)).toBeNull();
  });
  it('выбирает лексикографически первый кратчайший путь при равной длине', () => {
    expect(shortestPath('KAZ', 'RUS', countries)).toEqual(['KAZ', 'RUS']);
  });
});
