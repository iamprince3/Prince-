import { cpSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
if (
  createHash('sha256').update(readFileSync('public/hand.task')).digest('hex') !==
  'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
)
  throw Error('Unexpected hand model digest')
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/wasm', { recursive: true })
