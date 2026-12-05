const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const pkg = require('../package.json');

test('packaged nodes and credentials expose the expected native entry points', () => {
  assert.deepEqual(pkg.dependencies ?? {}, {});
  for (const entry of [...pkg.n8n.nodes, ...pkg.n8n.credentials]) assert.ok(fs.existsSync(entry), entry);
  const { ZoeRelay } = require('../dist/nodes/ZoeRelay/ZoeRelay.node');
  const { ZoeRelayTrigger } = require('../dist/nodes/ZoeRelay/ZoeRelayTrigger.node');
  const { ZoeRelayCatalog } = require('../dist/nodes/ZoeRelay/ZoeRelayCatalog.node');
  const { ZoeRelayApi } = require('../dist/credentials/ZoeRelayApi.credentials');
  assert.equal(new ZoeRelay().description.usableAsTool, undefined);
  assert.equal(new ZoeRelayCatalog().description.usableAsTool, true);
  assert.deepEqual(new ZoeRelayCatalog().description.properties[0].options.map(({ value }) => value), ['product']);
  assert.equal(new ZoeRelayTrigger().description.webhooks[0].httpMethod, 'POST');
  assert.equal(new ZoeRelayApi().properties[0].typeOptions.password, true);
});

test('each export uses an actual packaged node and never includes credentials', () => {
  const available = new Set(['zoeRelay', 'zoeRelayTrigger', 'zoeRelayCatalog']);
  const templates = fs.readdirSync('templates').filter((file) => file.endsWith('.json'));
  assert.ok(templates.length >= 10);
  for (const name of templates) {
    const { nodes, active } = JSON.parse(fs.readFileSync(`templates/${name}`, 'utf8'));
    assert.equal(active, false, name);
    assert.ok(nodes.some(({ type }) => available.has(type.split('.').at(-1))), name);
    assert.ok(nodes.every((node) => !Object.hasOwn(node, 'credentials')), name);
  }
});
