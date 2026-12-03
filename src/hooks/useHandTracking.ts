import { useCallback, useEffect, useRef } from 'react'
import { interactionManager } from '../interaction/interactionManager'
import {
  CameraAccessError,
  listVideoInputDevices,
  startCameraStream,
  stopMediaStream,
} from '../services/cameraService'
import { useInteractionStore } from '../store/interactionStore'
import { useSettingsStore } from '../store/settingsStore'
import { GestureKind } from '../vision/gestureTypes'
import { HandTrackerService } from '../vision/handTracker'

/**
 * Shared media stream holder so CameraPreview can display the active webcam
 * even when mounted/unmounted without interrupting HandTrackerService.
 */
let activeMediaStream: MediaStream | null = null
const streamListeners = new Set<(stream: MediaStream | null) => void>()

export function getActiveMediaStream(): MediaStream | null {
  return activeMediaStream
}

export function subscribeMediaStream(
  listener: (stream: MediaStream | null) => void,
): () => void {
  streamListeners.add(listener)
  listener(activeMediaStream)
  return () => {
    streamListeners.delete(listener)
  }
}

function setActiveMediaStream(stream: MediaStream | null): void {
  activeMediaStream = stream
  for (const listener of streamListeners) {
    listener(stream)
  }
}

export function useHandTracking() {
  const trackerRef = useRef<HandTrackerService | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mountedRef = useRef(true)

  const selectedCameraId = useSettingsStore((s) => s.selectedCameraId)
  const setMouseFallbackMode = useSettingsStore((s) => s.setMouseFallbackMode)
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted)

  const setAppPhase = useInteractionStore((s) => s.setAppPhase)
  const setInitStatus = useInteractionStore((s) => s.setInitStatus)
  const setCameraState = useInteractionStore((s) => s.setCameraState)
  const setCameraEnabled = useInteractionStore((s) => s.setCameraEnabled)
  const setAvailableCameras = useInteractionStore((s) => s.setAvailableCameras)
  const setTrackingTelemetry = useInteractionStore((s) => s.setTrackingTelemetry)
  const setOnboardingOpen = useInteractionStore((s) => s.setOnboardingOpen)
  const pushToast = useInteractionStore((s) => s.pushToast)

  const getOrCreateVideo = useCallback((): HTMLVideoElement => {
    if (videoRef.current) return videoRef.current
    const video = document.createElement('video')
    video.playsInline = true
    video.muted = true
    video.autoplay = true
    videoRef.current = video
    return video
  }, [])

  const stopCameraAndTracking = useCallback(() => {
    trackerRef.current?.stopLoop()
    interactionManager.reset()
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    stopMediaStream(activeMediaStream)
    setActiveMediaStream(null)
    setCameraEnabled(false)
    setCameraState('off', null)
    setTrackingTelemetry({
      trackingStatus: 'idle',
      handDetected: false,
      handedness: 'Unknown',
      currentGesture: GestureKind.NONE,
      gestureConfidence: 0,
      isPausedByFist: false,
    })
  }, [setCameraEnabled, setCameraState, setTrackingTelemetry])

  const startTrackingPipeline = useCallback(
    async (deviceId?: string | null) => {
      setAppPhase('initializing')
      setInitStatus('Requesting webcam permission...', null)
      setCameraState('requesting', null)

      let stream: MediaStream
      try {
        stream = await startCameraStream(deviceId ?? selectedCameraId)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to access webcam.'
        const status =
          err instanceof CameraAccessError && err.code === 'denied'
            ? 'denied'
            : err instanceof CameraAccessError && err.code === 'not-found'
              ? 'not-found'
              : 'error'
        setCameraState(status, message)
        setCameraEnabled(false)
        setTrackingTelemetry({ trackingStatus: 'error' })
        setInitStatus('Camera initialization failed', message)
        setAppPhase('welcome')
        return false
      }

      if (!mountedRef.current) {
        stopMediaStream(stream)
        return false
      }

      stopMediaStream(activeMediaStream)
      setActiveMediaStream(stream)
      setCameraState('active', null)
      setCameraEnabled(true)

      const devices = await listVideoInputDevices().catch(() => [])
      setAvailableCameras(devices)

      const video = getOrCreateVideo()
      video.srcObject = stream
      try {
        await video.play()
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Video playback could not start.'
        setCameraState('error', msg)
        setInitStatus('Video stream failed', msg)
        setAppPhase('welcome')
        return false
      }

      if (!trackerRef.current) {
        trackerRef.current = new HandTrackerService()
      }

      try {
        await trackerRef.current.initialize((status, msg) => {
          setTrackingTelemetry({ trackingStatus: status })
          setInitStatus(msg, null)
        })
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'MediaPipe HandLandmarker model failed to load.'
        setTrackingTelemetry({ trackingStatus: 'error' })
        setInitStatus('Vision model failed', msg)
        setAppPhase('welcome')
        return false
      }

      if (!mountedRef.current) return false

      setTrackingTelemetry({ trackingStatus: 'ready' })
      setInitStatus('Holographic workspace online', null)
      setMouseFallbackMode(false)

      trackerRef.current.startLoop(
        video,
        () => useSettingsStore.getState().cursorSmoothing,
        {
          onFrame: (frame) => {
            interactionManager.processFrame(frame)
          },
        },
      )

      setAppPhase('workspace')
      if (!onboardingCompleted) {
        setOnboardingOpen(true)
      }
      pushToast('Real-time hand tracking active')
      return true
    },
    [
      getOrCreateVideo,
      onboardingCompleted,
      pushToast,
      selectedCameraId,
      setAppPhase,
      setAvailableCameras,
      setCameraEnabled,
      setCameraState,
      setInitStatus,
      setMouseFallbackMode,
      setOnboardingOpen,
      setTrackingTelemetry,
    ],
  )

  const toggleCamera = useCallback(async () => {
    const enabled = useInteractionStore.getState().cameraEnabled
    if (enabled) {
      stopCameraAndTracking()
      pushToast('Camera paused')
    } else {
      await startTrackingPipeline(useSettingsStore.getState().selectedCameraId)
    }
  }, [pushToast, startTrackingPipeline, stopCameraAndTracking])

  const switchCamera = useCallback(
    async (deviceId: string) => {
      useSettingsStore.getState().setSelectedCameraId(deviceId)
      if (useInteractionStore.getState().cameraEnabled) {
        await startTrackingPipeline(deviceId)
      }
    },
    [startTrackingPipeline],
  )

  const enterMouseFallback = useCallback(() => {
    stopCameraAndTracking()
    setMouseFallbackMode(true)
    setAppPhase('workspace')
    pushToast('Entered Mouse Fallback Mode')
  }, [pushToast, setAppPhase, setMouseFallbackMode, stopCameraAndTracking])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      trackerRef.current?.dispose()
      trackerRef.current = null
      stopMediaStream(activeMediaStream)
      setActiveMediaStream(null)
    }
  }, [])

  return {
    startTrackingPipeline,
    stopCameraAndTracking,
    toggleCamera,
    switchCamera,
    enterMouseFallback,
  }
}
