import { env, pipeline } from '@huggingface/transformers'

// The model and runtime are fetched on demand. Only PCM from the local tab
// enters this worker. No API for speech recognition is involved.
env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
env.backends.onnx.wasm.proxy = false

let whisper
const downloads = new Map()
function progress({ status, file, loaded }) {
  if (status !== 'progress' || !file.endsWith('.onnx')) return
  const mb = Math.floor(loaded / 1048576)
  if (downloads.get(file) === mb) return
  downloads.set(file, mb)
  self.postMessage({
    type: 'loading',
    mb: [...downloads.values()].reduce((a, b) => a + b, 0),
  })
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      whisper = await pipeline(
        'automatic-speech-recognition',
        data.compact
          ? 'onnx-community/whisper-tiny'
          : 'onnx-community/whisper-base',
        {
          dtype: 'q8',
          device: 'wasm',
          progress_callback: progress,
        },
      )
      self.postMessage({ type: 'ready' })
      return
    }
    const result = await whisper(data.samples, {
      language: 'german',
      task: 'transcribe',
      return_timestamps: true,
    })
    const segments = result.chunks?.length
      ? result.chunks
      : [{ text: result.text }]
    self.postMessage({
      type: 'result',
      segments: segments.map((chunk) => ({
        offset: chunk.timestamp?.[0] ?? 0,
        text: chunk.text.trim(),
      })),
    })
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message })
  }
}
