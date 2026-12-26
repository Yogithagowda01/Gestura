import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const glbCache = new Map<string, Promise<THREE.Group>>()

/**
 * Loads and caches a GLB scene once per URL to avoid redundant network fetches
 * or geometry/mesh reloads when switching between Skull, Brain, and 3D Objects.
 */
export function loadCachedGlb(url: string): Promise<THREE.Group> {
  const existing = glbCache.get(url)
  if (existing) return existing

  const loader = new GLTFLoader()
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        resolve(gltf.scene)
      },
      undefined,
      (err) => {
        glbCache.delete(url)
        reject(err instanceof Error ? err : new Error(String(err)))
      },
    )
  })

  glbCache.set(url, promise)
  return promise
}
