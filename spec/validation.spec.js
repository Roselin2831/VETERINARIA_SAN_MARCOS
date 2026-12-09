import { validateAuth, validateProduct, validateCheckout } from '../src/services/validation';

describe('Validación de formularios en JavaScript', () => {
  const account = { name: 'Ana Pérez', email: 'ana@test.cl', password: 'Secreta1!' };
  const product = { name: 'Collar', category: 'Salud', price: '5990', stock: '5', description: 'Collar para perro' };
  const checkout = { name: 'Ana', email: 'ana@test.cl', address: 'Calle 123', delivery: 'Retiro en veterinaria', payment: 'Transferencia' };
  it('acepta un registro válido y rechaza nombres con espacios', () => {
    expect(validateAuth(account, true)).toBe('');
    expect(validateAuth({ ...account, name: '   ' }, true)).not.toBe('');
  });
  it('rechaza correos y contraseñas inválidos antes de llamar a la API', () => {
    expect(validateAuth({ ...account, email: 'sin-correo' }, false)).not.toBe('');
    expect(validateAuth({ ...account, password: '' }, false)).not.toBe('');
    expect(validateAuth({ ...account, password: '123' }, true)).not.toBe('');
    expect(validateAuth({ ...account, password: 'á'.repeat(40) }, true)).toContain('72 bytes');
  });
  it('acepta precios en CLP enteros, incluso cero', () => {
    expect(validateProduct(product)).toBe('');
    expect(validateProduct({ ...product, price: 0, stock: 0 })).toBe('');
  });
  it('rechaza precios vacíos, decimales y negativos', () => {
    for (const price of ['', ' ', '-1', '12.5', 'abc', '100000001']) expect(validateProduct({ ...product, price })).not.toBe('');
  });
  it('rechaza stock fraccionario, categorías y descripciones inválidas', () => {
    expect(validateProduct({ ...product, stock: 1.5 })).not.toBe('');
    expect(validateProduct({ ...product, category: 'Otra' })).not.toBe('');
    expect(validateProduct({ ...product, description: ' ' })).not.toBe('');
  });
  it('acepta una foto https y rechaza protocolos ejecutables', () => {
    expect(validateProduct({ ...product, imageUrl: 'https://example.com/foto.jpg' })).toBe('');
    expect(validateProduct({ ...product, imageUrl: '/img/productos/shampoo.webp' })).toBe('');
    expect(validateProduct({ ...product, imageUrl: 'javascript:alert(1)' })).not.toBe('');
  });
  it('valida los datos y las opciones de entrega del pedido', () => {
    expect(validateCheckout(checkout)).toBe('');
    expect(validateCheckout({ ...checkout, address: ' ' })).not.toBe('');
    expect(validateCheckout({ ...checkout, delivery: '' })).not.toBe('');
    expect(validateCheckout({ ...checkout, payment: '' })).not.toBe('');
  });
});
