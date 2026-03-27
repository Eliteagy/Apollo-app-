import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\x1b[31m%s\x1b[0m', '--------------------------------------------------');
console.log('\x1b[31m%s\x1b[0m', '   APOLLO PRO - BOOTSTRAP NEURAL (MODO PRO)       ');
console.log('\x1b[31m%s\x1b[0m', '--------------------------------------------------');

// 1. Check Node.js version
const nodeVersion = process.versions.node.split('.')[0];
if (parseInt(nodeVersion) < 18) {
  console.error('\x1b[31m%s\x1b[0m', 'ERRO: NodeJS 18+ é necessário para o modo Apollo Pro.');
  process.exit(1);
}
console.log('\x1b[32m%s\x1b[0m', '✓ Versão do NodeJS validada (18+).');

// 2. Configure Directories
const dirs = ['dist', 'dist_electron', 'storage', 'storage/neural_memory'];

dirs.forEach(dir => {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log('\x1b[32m%s\x1b[0m', `✓ Diretório configurado: ${dir}`);
  } else {
    console.log('\x1b[34m%s\x1b[0m', `ℹ Diretório já existe: ${dir}`);
  }
});

// 3. Finalize
console.log('\x1b[31m%s\x1b[0m', '--------------------------------------------------');
console.log('\x1b[32m%s\x1b[0m', '   BOOTSTRAP CONCLUÍDO COM SUCESSO.               ');
console.log('\x1b[32m%s\x1b[0m', '   Execute "npm run build" para gerar o binário.  ');
console.log('\x1b[31m%s\x1b[0m', '--------------------------------------------------');
