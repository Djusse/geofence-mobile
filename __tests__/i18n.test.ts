import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';

import { setLocale, tr } from '@/i18n';
import { EN } from '@/i18n/en';

const ROOT = path.resolve(__dirname, '..');
const DIRS = ['app', 'components', 'constants', 'services', 'utils', 'hooks', 'store'];

/** Textes passés à `tr()` ou `msg()` dans le code. */
function usedKeys(dir: string, found: Set<string>): Set<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) usedKeys(file, found);
    else if (/\.tsx?$/.test(entry.name)) {
      const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node) && /^(tr|msg)$/.test(node.expression.getText(source))) {
          const [first] = node.arguments;
          if (first && ts.isStringLiteralLike(first)) found.add(first.text);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
  }
  return found;
}

describe('traduction', () => {
  afterAll(() => setLocale('fr'));

  it('chaque texte de tr() a sa traduction anglaise', () => {
    const found = new Set<string>();
    DIRS.forEach((dir) => usedKeys(path.join(ROOT, dir), found));
    expect([...found].filter((key) => !(key in EN))).toEqual([]);
  });

  it('garde les mêmes {n} dans les deux langues', () => {
    const slots = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort().join();
    expect(Object.entries(EN).filter(([fr, en]) => slots(fr) !== slots(en))).toEqual([]);
  });

  it('suit la langue choisie', async () => {
    await setLocale('en');
    expect(tr('Erreur HTTP {0}', 500)).toBe('HTTP error 500');
    await setLocale('fr');
    expect(tr('Erreur HTTP {0}', 500)).toBe('Erreur HTTP 500');
  });
});
