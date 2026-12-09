const emailError = (email = '') => {
  const value = email.trim();
  return value.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? 'Ingresa un correo electrónico válido (máximo 160 caracteres).' : '';
};
const nameError = (name = '') => !name.trim() || name.trim().length > 120 ? 'Ingresa un nombre de hasta 120 caracteres.' : '';

export function validateAuth(form, registering) {
  if (registering && nameError(form.name)) return nameError(form.name);
  if (emailError(form.email)) return emailError(form.email);
  if (!form.password) return 'Ingresa tu contraseña.';
  if (registering && form.password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
  if (new TextEncoder().encode(form.password).length > 72) return 'La contraseña no puede superar 72 bytes UTF-8.';
  return '';
}

export function validateProduct(form) {
  if (nameError(form.name)) return nameError(form.name);
  if (!['Alimentos', 'Higiene', 'Salud'].includes(form.category)) return 'Selecciona una categoría válida.';
  for (const [field, label, max] of [['price', 'precio', 100_000_000], ['stock', 'stock', 1_000_000]]) {
    const number = Number(form[field]);
    if (String(form[field] ?? '').trim() === '' || !Number.isInteger(number) || number < 0 || number > max) return `El ${label} debe ser un entero entre 0 y ${max}.`;
  }
  if (!form.description?.trim() || form.description.trim().length > 500) return 'Ingresa una descripción de hasta 500 caracteres.';
  if ((form.emoji || '').length > 16) return 'El ícono es demasiado largo.';
  const image = form.imageUrl?.trim();
  if (image && (image.length > 2048 || !/^(https?:\/\/[^\s]+|\/img\/(productos|fotos)\/[a-zA-Z0-9_-]+\.(webp|png|jpe?g))$/.test(image))) return 'Selecciona una foto de la galería o una URL http o https válida.';
  return '';
}

export function validateCheckout(form) {
  if (nameError(form.name)) return nameError(form.name);
  if (emailError(form.email)) return emailError(form.email);
  if (!form.address?.trim() || form.address.trim().length > 255) return 'Ingresa una dirección de hasta 255 caracteres.';
  if (!['Despacho a domicilio', 'Retiro en veterinaria'].includes(form.delivery)) return 'Selecciona el tipo de entrega.';
  if (!['Tarjeta de débito', 'Tarjeta de crédito', 'Transferencia'].includes(form.payment)) return 'Selecciona el medio de pago.';
  return '';
}
