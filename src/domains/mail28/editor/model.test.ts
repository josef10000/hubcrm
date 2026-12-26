import { expect, it } from 'vitest';
import { block, checks, draft, render, safe, split, variables } from './model';
it('bloqueia URLs e marcação injetada', () => {
  const m = draft();
  m.blocks = [block('Botão', '<script>x</script>', 'javascript:alert(1)')];
  expect(render(m, 'Marca')).not.toContain('<script>');
  expect(render(m, 'Marca')).not.toContain('javascript:');
  expect(safe('http://example.com')).toBe('');
  expect(checks(m).every(([ok]) => ok)).toBe(false);
});
it('escapa valores e mantém descadastro para o provedor', () => {
  expect(variables('{{contact.first_name}} {{brand.name}}', 'Loja')).toBe('visitante Loja');
  expect(render(draft(), '<b>')).toContain('&lt;b&gt;');
  expect(render(draft(), 'Marca')).toContain('{{unsubscribe_url}}');
});
it('sorteia grupos disjuntos sem repetir inscrições', () => {
  const { a, b, holdout } = split(['1', '1', '2', '3', '4'], 25, () => 0.5);
  expect(holdout).toHaveLength(1);
  expect([...a, ...b, ...holdout].sort()).toEqual(['1', '2', '3', '4']);
});
