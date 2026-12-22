import { context } from 'esbuild'

export async function serve(port = 0) {
  const ctx = await context({ write: false })
  try {
    const server = await ctx.serve({ servedir: '.', host: '127.0.0.1', port })
    return { url: 'http://127.0.0.1:' + server.port + '/', close: () => ctx.dispose() }
  } catch (error) {
    await ctx.dispose()
    throw error
  }
}
