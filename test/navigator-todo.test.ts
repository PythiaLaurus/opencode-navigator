import { expect, test } from 'bun:test'

import { type NavigatorTodoState, createManagedTodos } from '../src/entities/todo/server'
import server from '../src/server'

import type { Plugin } from '@opencode/plugin'

test('Navigator Todo persists isolated session lists and serializes simultaneous changes', async () => {
  const stored = new Map<string, NavigatorTodoState>()
  const events: { sessionID: string; state: NavigatorTodoState }[] = []
  const storage = {
    get: async (key: string) => stored.get(key),
    set: async (key: string, value: NavigatorTodoState) => {
      await Promise.resolve()
      stored.set(key, value)
    },
  }
  const todos = createManagedTodos(storage, async (sessionID, state) => {
    events.push({ sessionID, state })
  })

  expect(await todos.list('ses_one')).toEqual({ todos: [], guidance: false })
  await Promise.all([
    todos.replace('ses_one', [{ content: 'Review', status: 'in_progress' }]),
    todos.guidance('ses_one', true),
  ])
  await todos.replace('ses_two', [{ content: 'Publish', status: 'pending' }])

  expect(await createManagedTodos(storage, async () => {}).list('ses_one')).toEqual({
    todos: [{ content: 'Review', status: 'in_progress' }],
    guidance: true,
  })
  expect((await todos.list('ses_two')).guidance).toBe(false)
  expect(events.map((event) => event.sessionID)).toEqual(['ses_one', 'ses_one', 'ses_two'])
})

test('the MCP-only server retains identity without Todo, quota or custom hooks', async () => {
  const calls: string[] = []
  const host = {
    storage: {
      get: async () => {
        calls.push('storage.get')
      },
      set: async () => {
        calls.push('storage.set')
      },
    },
    rpc: {
      register: async () => {
        calls.push('rpc.register')
      },
    },
    session: {
      hook: async () => {
        calls.push('session.hook')
      },
    },
    tool: {
      transform: async () => {
        calls.push('tool.transform')
      },
    },
  } as unknown as Plugin.Context
  expect(server.id).toBe('opencode-navigator.todo-server')
  await server.setup(host)
  expect(calls).toEqual([])
})
