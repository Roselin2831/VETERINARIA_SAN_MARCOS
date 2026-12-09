# Entrega final de Veterinaria San Marcos

Integrantes: Angel Gonzalez y Roselin Verdu. Curso DSY1104.

## Ejecutar y probar

Con Java iniciado en http://localhost:8080:

```powershell
npm ci
npm run dev
```

Las pruebas del código actual se ejecutan con Chrome instalado:

```powershell
npm test
npm run build
```

`npm test` prepara el bundle y ejecuta Jasmine/Karma. Las pruebas cubren sesión,
cliente HTTP, validación, servicios y ProductCard con el contexto de carrito.
El informe se genera en `coverage/html/index.html`; el JSON resumen y LCOV están
en `coverage/`. La cobertura corresponde a los archivos instrumentados importados
por las pruebas, no a toda la aplicación. `mockDb.js` y sus pruebas se conservan
como material histórico y no forman parte del conjunto actual.

## Cambios de esta entrega

- Validación JavaScript de registro, ingreso, productos y checkout, además de HTML
  y las validaciones del backend.
- Manejo de expiración JWT inválida como sesión vencida.
- Recuperación del carrito ante almacenamiento corrupto y límites de cantidad
  aplicados también en el contexto de React.
- Pruebas aisladas con respuestas HTTP controladas y carrito v3 limpio por caso.
- Correcciones responsive de administración, tabla y resumen de compra.
- Checkout identificado como demostración: no efectúa cobros reales.

La persistencia de `imageUrl` requiere la actualización complementaria del backend
(DTO, entidad, servicio y migraciones V3/V4). En local se utiliza H2 en memoria;
el perfil de producción y Docker usan MySQL. El documento clínico “Forma A” del
repositorio tiene un alcance distinto del de esta tienda online.
