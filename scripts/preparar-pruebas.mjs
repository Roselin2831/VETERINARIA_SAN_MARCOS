import { build } from 'esbuild';
import { transformSync } from '@babel/core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';

const generated = 'tests/.generados';
mkdirSync(generated, { recursive: true });
writeFileSync(`${generated}/entrada-pruebas.js`, `
  import '../../spec/session.spec.js';
  import '../../spec/api.spec.js';
  import '../../spec/validation.spec.js';
  import '../../spec/ProductCard.spec.jsx';
  import '../../spec/ShopContext.spec.jsx';
`);

// Medir el código actual importado por las pruebas, excluyendo dependencias
// y la base simulada de etapas anteriores.
await build({
  entryPoints: [`${generated}/entrada-pruebas.js`],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  jsx: 'automatic',
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify('http://localhost:8080/api'),
    'import.meta.env.DEV': 'false',
    'process.env.NODE_ENV': JSON.stringify('test')
  },
  outfile: `${generated}/pruebas.bundle.js`,
  plugins: [{
    name: 'cobertura-codigo-actual',
    setup(builder) {
      builder.onLoad({ filter: /\.[jt]sx?$/ }, ({ path }) => {
        const name = relative(resolve('src'), path).replaceAll('\\', '/');
        if (name.startsWith('..') || name.startsWith('data/')) return;
        const result = transformSync(readFileSync(path, 'utf8'), {
          filename: path,
          babelrc: false,
          configFile: false,
          parserOpts: { plugins: ['jsx'] },
          plugins: [['babel-plugin-istanbul', { include: ['src/**'] }]]
        });
        return { contents: result.code, loader: path.endsWith('.jsx') ? 'jsx' : 'js' };
      });
    }
  }]
});
console.log('Pruebas del código actual preparadas para Jasmine y Karma.');
