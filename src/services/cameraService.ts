export interface CameraDeviceInfo {
  deviceId: string
  label: string
}

export interface BrowserCompatibilityInfo {
  hasMediaDevices: boolean
  hasGetUserMedia: boolean
  hasWebGL2: boolean
  hasWebAssembly: boolean
  isSecureContext: boolean
  userAgent: string
  platform: string
}

export class CameraAccessError extends Error {
  readonly code: 'unsupported' | 'denied' | 'not-found' | 'in-use' | 'unknown'

  constructor(
    code: 'unsupported' | 'denied' | 'not-found' | 'in-use' | 'unknown',
    message: string,
  ) {
    super(message)
    this.name = 'CameraAccessError'
    this.code = code
  }
}

export function checkBrowserCompatibility(): BrowserCompatibilityInfo {
  const hasMediaDevices = typeof navigator !== 'undefined' && 'mediaDevices' in navigator
  const hasGetUserMedia =
    hasMediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'

  let hasWebGL2 = false
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas')
      hasWebGL2 = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
    } catch {
      hasWebGL2 = false
    }
  }

  return {
    hasMediaDevices,
    hasGetUserMedia,
    hasWebGL2,
    hasWebAssembly: typeof WebAssembly === 'object',
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
    platform: typeof navigator !== 'undefined' ? navigator.platform || 'Unknown' : 'Unknown',
  }
}

export async function listVideoInputDevices(): Promise<CameraDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return []
  }
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices
    .filter((d) => d.kind === 'videoinput')
    .map((d, index) => ({
      deviceId: d.deviceId,
      label: d.label || `Webcam ${index + 1}`,
    }))
}

export async function startCameraStream(
  deviceId?: string | null,
): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new CameraAccessError(
      'unsupported',
      'Camera API (navigator.mediaDevices.getUserMedia) is not available in this browser or context.',
    )
  }

  const videoConstraints: MediaTrackConstraints = {
    width: { ideal: 640 },
    height: { ideal: 480 },
    frameRate: { ideal: 30, max: 30 },
  }

  if (deviceId) {
    videoConstraints.deviceId = { exact: deviceId }
  } else {
    videoConstraints.facingMode = 'user'
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: false,
    })
  } catch (err) {
    // If specific deviceId failed, retry with default camera
    if (deviceId && err instanceof DOMException && err.name === 'OverconstrainedError') {
      return await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
    }

    if (err instanceof DOMException) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        throw new CameraAccessError(
          'denied',
          'Webcam permission was denied. Allow camera access in your browser site settings, or continue with Mouse Fallback mode.',
        )
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        throw new CameraAccessError(
          'not-found',
          'No webcam device was detected on this system.',
        )
      }
      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        throw new CameraAccessError(
          'in-use',
          'The webcam is currently in use by another application or tab.',
        )
      }
    }

    throw new CameraAccessError(
      'unknown',
      err instanceof Error ? err.message : 'Unable to initialize webcam stream.',
    )
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return
  for (const track of stream.getTracks()) {
    track.stop()
  }
}
