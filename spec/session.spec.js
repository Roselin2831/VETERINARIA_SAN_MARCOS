import { clearSession, isTokenExpired, readSession, saveSession, SESSION_KEY, tokenExpiresAt } from '../src/services/session';

describe('Sesión JWT del navegador', () => {
  const token = (payload) => `cabecera.${btoa(JSON.stringify(payload))}.firma`;
  afterEach(() => localStorage.removeItem(SESSION_KEY));
  it('lee una sesión inexistente como null', () => {
    clearSession();
    expect(readSession()).toBeNull();
  });
  it('guarda y recupera los tokens y el usuario al recargar', () => {
    const data = { accessToken: 'a', refreshToken: 'r', user: { id: 1, role: 'CLIENTE' } };
    saveSession(data);
    expect(readSession()).toEqual(data);
  });
  it('tolera almacenamiento corrupto y permite cerrar sesión', () => {
    localStorage.setItem(SESSION_KEY, '{invalido');
    expect(readSession()).toBeNull();
    clearSession();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('reconoce tokens vigentes y vencidos', () => {
    const future = Math.floor(Date.now() / 1000) + 120;
    expect(tokenExpiresAt(token({ exp: future }))).toBe(future * 1000);
    expect(isTokenExpired(token({ exp: future }))).toBeFalse();
    expect(isTokenExpired(token({ exp: 1 }))).toBeTrue();
    expect(isTokenExpired(null)).toBeTrue();
  });
  it('renueva antes del vencimiento según el margen', () => {
    const soon = token({ exp: Math.floor(Date.now() / 1000) + 10 });
    expect(isTokenExpired(soon)).toBeFalse();
    expect(isTokenExpired(soon, 30_000)).toBeTrue();
  });
  it('rechaza tokens malformados o sin fecha de expiración numérica', () => {
    expect(isTokenExpired('incorrecto')).toBeTrue();
    expect(isTokenExpired(token({}))).toBeTrue();
    expect(isTokenExpired(token({ exp: 'manana' }))).toBeTrue();
  });
});
