import { defineConfig } from '@vscode/test-cli';
import os from 'node:os';
import path from 'node:path';

// Só os testes de integração rodam dentro de um VS Code real.
// Os unitários (src/tests/**, exceto integration/) rodam com Mocha e o
// mock de 'vscode' via `npm run test:unit`.
//
// user-data-dir fica fora do repositório: dentro dele o caminho passa do
// limite de 103 caracteres do socket IPC no macOS e o VS Code não sobe.
const userDataDir = path.join(os.tmpdir(), 'msgram-vscode-test');

const run = (label, locale, installExtensions = []) => ({
	label,
	installExtensions,
	files: 'out/tests/integration/**/*.test.js',
	launchArgs: ['--user-data-dir', `${userDataDir}-${label}`, ...(installExtensions.length ? [] : ['--disable-extensions']), '--locale', locale],
	mocha: {
		ui: 'tdd',
		timeout: 20000,
	},
});

export default defineConfig([run('en', 'en'), run('pt-br', 'pt-br', ['MS-CEINTL.vscode-language-pack-pt-BR'])]);
