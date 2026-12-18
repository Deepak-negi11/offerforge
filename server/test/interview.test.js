import assert from 'node:assert/strict'
import { test } from 'node:test'
import { interview } from '../src/interview.js'

const key = 'only-for-testing'
async function call(extra = {}) {
  const res = {
    code: 200,
    status(code) {
      this.code = code
      return this
    },
    json(data) {
      this.data = data
    },
  }
  await interview({ body: { provider: 'groq', model: 'test', action: 'probe', key, context: { answer: 'example' }, ...extra } }, res)
  assert.ok(!JSON.stringify(res).includes(key))
  return res
}

test('mock credentials are scoped to the selected endpoint and excluded from prompts', async (t) => {
  const hosts = []
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    hosts.push(new URL(url).host)
    assert.equal(opts.redirect, 'error')
    const body = JSON.parse(opts.body)
    assert.ok(!opts.body.includes(key))
    if (new URL(url).host === 'api.anthropic.com') {
      assert.equal(opts.headers['x-api-key'], key)
      assert.equal(opts.headers.Authorization, undefined)
      assert.equal(body.messages[0].role, 'user')
      assert.ok(body.system)
      return Response.json({ content: [{ type: 'text', text: '{"question":"How?"}' }] })
    }
    if (new URL(url).host === 'api.openai.com') assert.equal(body.max_completion_tokens, 2048)
    assert.equal(opts.headers.Authorization, 'Bearer ' + key)
    assert.ok(!opts.body.includes(key))
    return Response.json({ choices: [{ message: { content: '{"question":"How?"}' } }] })
  })
  assert.equal((await call({ provider: 'https://example.org' })).code, 400)
  assert.equal((await call({ key: '' })).code, 400)
  assert.equal((await call()).data.question, 'How?')
  assert.equal((await call({ provider: 'gemini' })).data.question, 'How?')
  for (const provider of ['openai', 'anthropic', 'deepseek', 'openrouter']) {
    assert.equal((await call({ provider })).data.question, 'How?')
  }
  assert.deepEqual(hosts, [
    'api.groq.com',
    'generativelanguage.googleapis.com',
    'api.openai.com',
    'api.anthropic.com',
    'api.deepseek.com',
    'openrouter.ai',
  ])
})
test('rejected keys, quota limits, malformed feedback and invented ids are handled safely', async (t) => {
  let reply
  t.mock.method(globalThis, 'fetch', async () => reply)
  for (const status of [401, 429]) {
    reply = new Response(key, { status })
    assert.equal((await call()).code, status === 429 ? 429 : 502)
  }
  for (const content of ['invalid', JSON.stringify({ question: key }), JSON.stringify({ score: 50, feedback: 'a', improve: 'b' })]) {
    reply = Response.json({ choices: [{ message: { content } }] })
    assert.equal((await call({ action: 'review' })).code, 502)
  }
  reply = Response.json({ choices: [{ message: { content: '{"ids":["fake"]}' } }] })
  assert.equal((await call({ action: 'pick', context: { count: 1, options: [{ id: 'valid' }] } })).code, 502)
})

test('model discovery uses allowlisted provider endpoints without key in URL and follows pagination', async (t) => {
  const routes = new Map([
    ['openai', 'api.openai.com/v1/models'],
    ['anthropic', 'api.anthropic.com/v1/models'],
    ['gemini', 'generativelanguage.googleapis.com/v1beta/models'],
    ['deepseek', 'api.deepseek.com/models'],
    ['groq', 'api.groq.com/openai/v1/models'],
    ['openrouter', 'openrouter.ai/api/v1/models/user'],
  ])
  let provider
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const u = new URL(url)
    assert.equal(u.host + u.pathname, routes.get(provider))
    assert.ok(!url.includes(key))
    assert.equal(opts.redirect, 'error')
    assert.equal(opts.body, undefined)
    if (provider === 'anthropic') {
      assert.equal(opts.headers['x-api-key'], key)
      return Response.json(
        u.searchParams.has('after_id') ? { data: [{ id: 'other' }] } : { data: [{ id: 'first' }], has_more: true, last_id: 'first' },
      )
    }
    if (provider === 'gemini') {
      assert.equal(opts.headers['x-goog-api-key'], key)
      return Response.json(
        u.searchParams.has('pageToken')
          ? { models: [{ name: 'models/other' }] }
          : {
              models: [{ name: 'models/first' }, { name: 'models/vector', supportedGenerationMethods: ['embedContent'] }],
              nextPageToken: 'next',
            },
      )
    }
    assert.equal(opts.headers.Authorization, 'Bearer ' + key)
    return Response.json({ data: [{ id: 'first' }, { id: 'first' }, { id: 'other' }, { id: key }, { id: 'text-embedding-3-small' }] })
  })
  for (provider of routes.keys()) {
    const res = await call({ provider, action: 'models', model: undefined, context: undefined })
    assert.deepEqual(res.data.models, ['first', 'other'])
  }
})
