import { api, ApiError, refreshTokens, SESSION_EXPIRED_EVENT } from '../src/services/api';
import { clearSession, saveSession, readSession } from '../src/services/session';
import { createProduct } from '../src/services/productService';
import { createOrder } from '../src/services/orderService';

describe('Cliente HTTP e integración de servicios', () => {
  const token = (seconds) => `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))}.s`;
  const session = () => ({ accessToken: token(120), refreshToken: token(3600), user: { id: 1, role: 'CLIENTE' } });
  const response = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  let fetchSpy;
  beforeEach(() => { clearSession(); fetchSpy = spyOn(window, 'fetch'); });
  afterEach(() => clearSession());

  it('consulta el catálogo público sin enviar Authorization', async () => {
    saveSession(session());
    fetchSpy.and.resolveTo(response([{ id: 1 }]));
    expect(await api('/products', { auth: false })).toEqual([{ id: 1 }]);
    expect(fetchSpy.calls.mostRecent().args[1].headers.Authorization).toBeUndefined();
  });
  it('envía JSON y Bearer en una operación protegida', async () => {
    const data = session(); saveSession(data);
    fetchSpy.and.resolveTo(response({ id: 7 }, 201));
    await api('/products', { method: 'POST', body: { name: 'Collar' } });
    const options = fetchSpy.calls.mostRecent().args[1];
    expect(options.headers.Authorization).toBe(`Bearer ${data.accessToken}`);
    expect(JSON.parse(options.body).name).toBe('Collar');
  });
  it('acepta una eliminación 204 sin intentar leer JSON', async () => {
    fetchSpy.and.resolveTo(response(null, 204));
    expect(await api('/products/1', { method: 'DELETE' })).toBeNull();
  });
  it('conserva el mensaje y los campos de validación del backend', async () => {
    fetchSpy.and.resolveTo(response({ error: 'Precio inválido', fields: { price: 'Mínimo 0' } }, 400));
    try { await api('/products'); fail('Debe rechazar los datos'); }
    catch (err) { expect(err instanceof ApiError).toBeTrue(); expect(err.status).toBe(400); expect(err.fields.price).toBe('Mínimo 0'); }
  });
  it('muestra un error comprensible si la API no responde', async () => {
    fetchSpy.and.rejectWith(new TypeError('Failed to fetch'));
    await expectAsync(api('/products')).toBeRejectedWithError(ApiError, /No se pudo conectar/);
  });
  it('renueva un token vencido antes de la petición protegida', async () => {
    saveSession({ ...session(), accessToken: token(-60) });
    const renewed = session();
    fetchSpy.and.returnValues(Promise.resolve(response(renewed)), Promise.resolve(response({ id: 1 })));
    await api('/auth/me');
    expect(fetchSpy.calls.first().args[0]).toContain('/auth/refresh');
    expect(readSession().accessToken).toBe(renewed.accessToken);
    expect(fetchSpy.calls.count()).toBe(2);
  });
  it('reintenta solo una vez si la API devuelve 401', async () => {
    saveSession(session());
    fetchSpy.and.returnValues(Promise.resolve(response({ error: 'Vencido' }, 401)), Promise.resolve(response(session())), Promise.resolve(response({ id: 1 })));
    expect(await api('/auth/me')).toEqual({ id: 1 });
    expect(fetchSpy.calls.count()).toBe(3);
  });
  it('comparte una única renovación entre peticiones concurrentes', async () => {
    saveSession(session());
    fetchSpy.and.resolveTo(response(session()));
    await Promise.all([refreshTokens(), refreshTokens()]);
    expect(fetchSpy.calls.count()).toBe(1);
  });
  it('borra la sesión y avisa a React si la renovación falla', async () => {
    saveSession(session());
    fetchSpy.and.resolveTo(response({ error: 'No autorizado' }, 401));
    const listener = jasmine.createSpy('sesión vencida');
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);
    try {
      await expectAsync(refreshTokens()).toBeRejected();
      expect(readSession()).toBeNull();
      expect(listener).toHaveBeenCalledTimes(1);
    } finally { window.removeEventListener(SESSION_EXPIRED_EVENT, listener); }
  });
  it('envía la foto y convierte precio y stock al crear productos', async () => {
    fetchSpy.and.resolveTo(response({ id: 2 }, 201));
    await createProduct({ name: 'Collar', category: 'Salud', price: '5000', stock: '3', imageUrl: ' https://example.com/collar.jpg ' });
    const body = JSON.parse(fetchSpy.calls.mostRecent().args[1].body);
    expect(body.price).toBe(5000); expect(body.stock).toBe(3);
    expect(body.imageUrl).toBe('https://example.com/collar.jpg');
  });
  it('envía solo identificadores y cantidades; el servidor calcula el total', async () => {
    fetchSpy.and.resolveTo(response({ id: 3 }, 201));
    await createOrder({ name: 'Ana', email: 'ana@test.cl', address: 'Calle 1' }, [{ id: 4, quantity: 2, price: 1 }]);
    const body = JSON.parse(fetchSpy.calls.mostRecent().args[1].body);
    expect(body.items).toEqual([{ productId: 4, quantity: 2 }]);
    expect(body.total).toBeUndefined();
  });
});
