import { Plugin } from '@opencode/plugin'

// Preserve the established plugin identity and private preference namespace.
// MCP is managed through the selected host's native API; no custom RPCs are needed.
export default Plugin.define({
  id: 'opencode-navigator.todo-server',
  async setup() {},
})
