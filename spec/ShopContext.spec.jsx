import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { ShopProvider, useShop } from '../src/context/ShopContext';

describe('Carrito persistido y límites de existencias', () => {
  const key = 'san-marcos-cart-v3';
  const product = { id: 1, name: 'Collar', category: 'Salud', price: 5990, stock: 3 };
  let shop;
  function Probe() {
    shop = useShop();
    return <><span data-testid="cart-count">{shop.cartCount}</span><span data-testid="cart-total">{shop.cartTotal}</span><span data-testid="loaded">{shop.loadingProducts ? 'loading' : 'ready'}</span></>;
  }
  async function show(saved) {
    if (saved !== undefined) localStorage.setItem(key, JSON.stringify(saved));
    render(<ShopProvider><Probe /></ShopProvider>);
    await waitFor(() => {
      if (screen.getByTestId('loaded').textContent !== 'ready') throw new Error('Catálogo todavía cargando');
    });
  }
  beforeEach(() => {
    localStorage.removeItem(key);
    spyOn(window, 'fetch').and.callFake(async () => new Response(JSON.stringify([product]), { status: 200 }));
  });
  afterEach(() => { cleanup(); localStorage.removeItem(key); });

  it('recupera un carrito vacío si el almacenamiento contiene un objeto', async () => {
    await show({ datos: 'corruptos' });
    expect(screen.getByTestId('cart-count').textContent).toBe('0');
  });
  it('descarta elementos nulos o con cantidades y precios inválidos', async () => {
    await show([null, { ...product, quantity: -1 }, { ...product, quantity: 1.5 }, { ...product, quantity: 2, price: 'no-numero' }]);
    expect(screen.getByTestId('cart-count').textContent).toBe('0');
  });
  it('actualiza el precio del carrito con el catálogo del servidor', async () => {
    await show([{ ...product, price: 10, quantity: 2 }]);
    expect(screen.getByTestId('cart-total').textContent).toBe('11980');
  });
  it('no agrega productos sin stock', async () => {
    await show();
    act(() => shop.addToCart({ ...product, stock: 0 }));
    expect(screen.getByTestId('cart-count').textContent).toBe('0');
  });
  it('limita la cantidad al stock actual e ignora cantidades fraccionarias', async () => {
    await show();
    act(() => shop.addToCart(product));
    act(() => shop.updateQuantity(product.id, 999));
    expect(screen.getByTestId('cart-count').textContent).toBe('3');
    act(() => shop.updateQuantity(product.id, 1.5));
    expect(screen.getByTestId('cart-count').textContent).toBe('3');
  });
  it('elimina el producto al llevar su cantidad a cero', async () => {
    await show();
    act(() => shop.addToCart(product));
    act(() => shop.updateQuantity(product.id, 0));
    expect(screen.getByTestId('cart-count').textContent).toBe('0');
  });
});
