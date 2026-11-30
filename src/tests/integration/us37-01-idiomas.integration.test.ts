import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const EXTENSION_ID = 'MeasureSoftGram.measuresoftgram';

type Strings = Record<string, string>;

function readJson(extensionPath: string, file: string): Strings {
    return JSON.parse(fs.readFileSync(path.join(extensionPath, file), 'utf-8'));
}

function editorLanguage(): 'pt-br' | 'en' {
    return vscode.env.language.toLowerCase() === 'pt-br' ? 'pt-br' : 'en';
}

suite(`@US37.01-CA4 Extensão no idioma do editor (${vscode.env.language})`, () => {
    let ext: vscode.Extension<unknown>;
    let nls: Strings;
    let nlsOther: Strings;
    let bundle: Strings;

    suiteSetup(async function () {
        this.timeout(60_000);
        ext = vscode.extensions.getExtension(EXTENSION_ID)!;
        assert.ok(ext, `extensão ${EXTENSION_ID} não encontrada no host de testes`);
        await ext.activate();
        const en = readJson(ext.extensionPath, 'package.nls.json');
        const pt = readJson(ext.extensionPath, 'package.nls.pt-br.json');
        [nls, nlsOther] = editorLanguage() === 'pt-br' ? [pt, en] : [en, pt];
        bundle = readJson(ext.extensionPath, 'l10n/bundle.l10n.pt-br.json');
    });

    test('os comandos aparecem no idioma do editor', () => {
        type Title = string | { value: string; original: string };
        const commands: Array<{ command: string; title: Title }> = ext.packageJSON.contributes.commands;
        assert.ok(commands.length > 0);
        const en = readJson(ext.extensionPath, 'package.nls.json');
        for (const { command, title: raw } of commands) {
            const title = typeof raw === 'string' ? raw : raw.value;
            if (typeof raw !== 'string') {
                assert.ok(Object.values(en).includes(raw.original), `${command} sem o original em inglês: ${raw.original}`);
            }
            assert.ok(!/^%.+%$/.test(title), `${command} sem tradução: ${title}`);
            const key = Object.keys(nls).find((candidate) => nls[candidate] === title);
            assert.ok(key, `${command} com título fora do package.nls do idioma: ${title}`);
            if (nlsOther[key!] !== nls[key!]) {
                assert.notStrictEqual(title, nlsOther[key!], `${command} no outro idioma`);
            }
        }
    });

    test('as views da barra lateral aparecem no idioma do editor', () => {
        const views: Array<{ id: string; name: string }> = ext.packageJSON.contributes.views['msgram-sidebar'];
        const names = views.map((view) => view.name);
        assert.deepStrictEqual(names, [nls['view.quality.name'], nls['view.panel.name']]);
    });

    test('as mensagens da extensão saem no idioma do editor', () => {
        const messages = ['Remove', 'Tokens removed. Configure again in Settings.', 'Error fetching repositories.'];
        for (const message of messages) {
            const expected = editorLanguage() === 'pt-br' ? bundle[message] : message;
            assert.ok(expected, `mensagem sem tradução no bundle pt-br: ${message}`);
            assert.strictEqual(vscode.l10n.t(message), expected);
        }
        assert.strictEqual(
            vscode.l10n.t('Could not register repository: {0}', 'x'),
            (editorLanguage() === 'pt-br' ? bundle['Could not register repository: {0}'] : 'Could not register repository: {0}').replace('{0}', 'x'),
        );
    });

    test('o painel recebe o bundle do idioma do editor', () => {
        if (editorLanguage() === 'pt-br') {
            assert.ok(vscode.l10n.uri, 'sem bundle carregado em pt-br');
            assert.strictEqual(path.basename(vscode.l10n.uri!.fsPath), 'bundle.l10n.pt-br.json');
        } else {
            assert.strictEqual(vscode.l10n.uri, undefined);
        }
    });

    test('todo texto do bundle pt-br tem tradução, sem texto vazio', () => {
        const source = readJson(ext.extensionPath, 'l10n/bundle.l10n.json');
        const missing = Object.keys(source).filter((message) => !bundle[message]?.trim());
        assert.deepStrictEqual(missing, []);
    });
});
