import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documents, execute } from './search17.mjs';
test('only explicitly reviewed metadata, IDs and supported modules', () => {
  const entry = { id: 'abc', kind: 'project', title: 'Retenção' };
  assert.deepEqual(documents([entry]), [{ ...entry, id: 'project_abc' }]);
  for (const bad of [
    { ...entry, token: 'x' },
    { ...entry, kind: 'user' },
    { ...entry, title: 'a@mail.org' },
  ])
    assert.throws(() => documents([bad]));
  assert.throws(() => documents([entry, entry]));
});
test('isolated organization indexes and completion acknowledgement', async () => {
  const paths = [];
  const fake = async (p) => {
    paths.push(p);
    return { hits: [], taskUid: 1, status: 'succeeded' };
  };
  await execute('find', 'Org', 'test', fake);
  await execute('find', 'org', 'test', fake);
  assert.notEqual(paths[0], paths[1]);
  await assert.rejects(execute('find', '../', 'test', fake));
  assert.equal(await execute('upsert', 'org', [{ id: 'a', title: 'A', kind: 'idea' }], fake), 'succeeded');
  assert.equal(paths.at(-1), '/tasks/1');
});

test('read key is limited to one index, search only, with an expiry', async () => {
  const result = await execute('issue-read-key', 'Org', undefined, async (path, key) => {
    assert.equal(path, '/keys');
    assert.deepEqual(key.actions, ['search']);
    assert.deepEqual(key.indexes, ['hub17_4f7267']);
    assert.ok(Date.parse(key.expiresAt) > Date.now());
    return { uid: 'id', key: 'scoped' };
  });
  assert.equal(result.index, 'hub17_4f7267');
});
