/** Catálogo controlado hasta conectar un catálogo de ciudades del servidor. */
export const CITIES = [
  'Barcelona', 'Barinas', 'Barquisimeto', 'Bogotá', 'Cabimas', 'Cali',
  'Caracas', 'Ciudad Bolívar', 'Ciudad Guayana', 'Coro', 'Cumaná', 'El Tigre',
  'Guarenas', 'La Guaira', 'Los Teques', 'Maracaibo', 'Maracay', 'Maturín',
  'Medellín', 'Mérida', 'Porlamar', 'Puerto La Cruz', 'Puerto Ordaz',
  'Punto Fijo', 'San Cristóbal', 'San Felipe', 'San Fernando de Apure',
  'Trujillo', 'Tucupita', 'Valencia', 'Valera', 'Valle de la Pascua',
] as const;

export function fold(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');
}
export function canonicalCity(input: string): string {
  return CITIES.find(city => fold(city) === fold(input)) ?? '';
}
export function isSupportedCity(input: string): boolean {
  return canonicalCity(input) !== '';
}

