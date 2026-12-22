import { serve } from './server.js'

const server = await serve(Number(process.env.PORT || 8080))
console.log('Tokyo Shift', server.url)
process.once('SIGINT', server.close)
