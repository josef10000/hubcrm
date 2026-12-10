import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve('src');
const violations: string[] = [];
function filesUnder(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(file);
    return file.endsWith('.tsx') ? [file] : [];
  });
}

for (const file of filesUnder(root)) {
  const relative = path.relative(process.cwd(), file);
  const sourceText = fs.readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const isSharedNativeBackingControl = relative === 'src/shared/components/HubSelect.tsx';
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = ts.isIdentifier(node.tagName) ? node.tagName.text.toLowerCase() : '';
      if (!isSharedNativeBackingControl && (tag === 'select' || tag === 'datalist')) {
        violations.push(`${relative}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1} usa <${tag}> nativo; use HubSelect/HubAutocomplete.`);
      }
      if (tag === 'input' && node.attributes.properties.some(attribute =>
        ts.isJsxAttribute(attribute) && ts.isIdentifier(attribute.name) && attribute.name.text === 'list')) {
        violations.push(`${relative}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1} usa input[list]; use HubAutocomplete.`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (violations.length) {
  console.error('Controles nativos não permitidos fora dos componentes compartilhados:');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exitCode = 1;
} else {
  console.log('Controles de opções: todos passam por HubSelect/HubAutocomplete.');
}
