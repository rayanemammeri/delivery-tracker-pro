import { describe, expect, it } from 'vitest';
import { parseCoords } from '../src/cloud/geo';

describe('Coordonnées GPS copiées depuis Google Maps', () => {
  it('lit « latitude, longitude »', () => {
    expect(parseCoords('45.4765, -75.7013')).toEqual({ lat: 45.4765, lng: -75.7013 });
    expect(parseCoords(' 45.4765,-75.7013 ')).toEqual({ lat: 45.4765, lng: -75.7013 });
    expect(parseCoords('45.4765 -75.7013')).toEqual({ lat: 45.4765, lng: -75.7013 });
  });
  it('refuse les valeurs impossibles ou mal écrites', () => {
    expect(parseCoords('95, 10')).toBeNull();
    expect(parseCoords('45, 200')).toBeNull();
    expect(parseCoords('rue Principale')).toBeNull();
    expect(parseCoords('45,4765, -75,7013')).toBeNull();
  });
});
