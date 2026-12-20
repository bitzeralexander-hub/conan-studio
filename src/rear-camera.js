// Both recording modes require the rear camera. Never retry with unconstrained video.
export async function rearCamera({ portrait = false, audio = true } = {}) {
  const devices = navigator.mediaDevices
  const unavailable = () =>
    new DOMException('Rückkamera nicht verfügbar', 'OverconstrainedError')
  if (!devices?.getSupportedConstraints?.().facingMode) throw unavailable()
  const media = await devices.getUserMedia({
    video: {
      facingMode: { exact: 'environment' },
      width: { ideal: portrait ? 1080 : 1920 },
      height: { ideal: portrait ? 1920 : 1080 },
      frameRate: { ideal: 30, max: 30 },
    },
    audio,
  })
  const track = media.getVideoTracks()[0]
  const facing = track?.getSettings?.().facingMode
  // Some browsers enforce the exact constraint but omit it in getSettings.
  if (!track || (facing && facing !== 'environment')) {
    media.getTracks().forEach((t) => t.stop())
    throw unavailable()
  }
  return media
}
