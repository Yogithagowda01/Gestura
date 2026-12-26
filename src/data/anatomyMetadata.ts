export type BrainLobeKey = 'frontal' | 'parietal' | 'temporal' | 'occipital'

export interface AnatomyHitInfo {
  meshName: string
  displayName: string
  category: string
  description: string
  lobeKey?: BrainLobeKey
  hemisphere?: 'left' | 'right' | 'midline'
}

export function formatGlbName(rawName: string): string {
  return rawName
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const SKULL_DESCRIPTIONS: Record<string, { category: string; description: string }> = {
  Frontal_bone: {
    category: 'Cranial Bone',
    description: 'Forms the forehead, roof of the orbits, and anterior cranial fossa.',
  },
  Left_parietal_bone: {
    category: 'Cranial Bone',
    description: 'Forms the left superior and lateral walls of the neurocranium.',
  },
  Right_parietal_bone: {
    category: 'Cranial Bone',
    description: 'Forms the right superior and lateral walls of the neurocranium.',
  },
  Occipital_bone: {
    category: 'Cranial Bone',
    description: 'Forms the posterior base of the skull and surrounds the foramen magnum.',
  },
  Left_temporal_bone: {
    category: 'Cranial Bone',
    description: 'Houses the left middle/inner ear structures and mandibular fossa.',
  },
  Right_temporal_bone: {
    category: 'Cranial Bone',
    description: 'Houses the right middle/inner ear structures and mandibular fossa.',
  },
  Sphenoid_bone: {
    category: 'Cranial Bone',
    description: 'Butterfly-shaped central skull base bone articulating with all cranial bones.',
  },
  Ethmoid_bone: {
    category: 'Cranial Bone',
    description: 'Spongy midline bone forming the nasal roof, septum, and medial orbital walls.',
  },
  Mandible: {
    category: 'Facial Bone',
    description: 'The lower jawbone; the only freely movable bone of the human skull.',
  },
  Left_maxilla: {
    category: 'Facial Bone',
    description: 'Left upper jawbone supporting the upper teeth and forming the hard palate.',
  },
  Right_maxilla: {
    category: 'Facial Bone',
    description: 'Right upper jawbone supporting the upper teeth and forming the hard palate.',
  },
  Left_zygomatic_bone: {
    category: 'Facial Bone',
    description: 'Left cheekbone forming the prominence of the cheek and lateral orbit.',
  },
  Right_zygomatic_bone: {
    category: 'Facial Bone',
    description: 'Right cheekbone forming the prominence of the cheek and lateral orbit.',
  },
  Left_nasal_bone: {
    category: 'Facial Bone',
    description: 'Small paired bone forming the left half of the bridge of the nose.',
  },
  Right_nasal_bone: {
    category: 'Facial Bone',
    description: 'Small paired bone forming the right half of the bridge of the nose.',
  },
  Left_lacrimal_bone: {
    category: 'Facial Bone',
    description: 'Smallest facial bone, located in the medial wall of the left orbit.',
  },
  Right_lacrimal_bone: {
    category: 'Facial Bone',
    description: 'Smallest facial bone, located in the medial wall of the right orbit.',
  },
  Left_palatine_bone: {
    category: 'Facial Bone',
    description: 'L-shaped bone contributing to the posterior hard palate and nasal cavity.',
  },
  Right_palatine_bone: {
    category: 'Facial Bone',
    description: 'L-shaped bone contributing to the posterior hard palate and nasal cavity.',
  },
  Left_inferior_nasal_concha: {
    category: 'Facial Bone',
    description: 'Scroll-like bone along the lateral wall of the left nasal cavity.',
  },
  Right_inferior_nasal_concha: {
    category: 'Facial Bone',
    description: 'Scroll-like bone along the lateral wall of the right nasal cavity.',
  },
  Vomer: {
    category: 'Facial Bone',
    description: 'Thin midline bone forming the inferior-posterior part of the nasal septum.',
  },
}

export function getSkullPartInfo(meshName: string): AnatomyHitInfo {
  const displayName = formatGlbName(meshName)
  const known = SKULL_DESCRIPTIONS[meshName]
  if (known) {
    return {
      meshName,
      displayName,
      category: known.category,
      description: known.description,
    }
  }

  if (
    meshName.includes('incisor') ||
    meshName.includes('canine') ||
    meshName.includes('premolar') ||
    meshName.includes('molar')
  ) {
    const isUpper = meshName.includes('_upper_')
    return {
      meshName,
      displayName,
      category: isUpper ? 'Maxillary Tooth' : 'Mandibular Tooth',
      description: `Individual ${isUpper ? 'upper' : 'lower'} dentition element anchored in the ${
        isUpper ? 'maxilla' : 'mandible'
      }.`,
    }
  }

  return {
    meshName,
    displayName,
    category: 'Skull Structure',
    description: 'Anatomical structure from gestura_skull.glb.',
  }
}

export const BRAIN_LOBE_INFO: Record<
  BrainLobeKey,
  { displayName: string; category: string; description: string; color: string }
> = {
  frontal: {
    displayName: 'Frontal Lobe',
    category: 'Major Cerebral Lobe',
    description:
      'Governs executive function, motor control (precentral gyrus), planning, and speech production.',
    color: '#38bdf8',
  },
  parietal: {
    displayName: 'Parietal Lobe',
    category: 'Major Cerebral Lobe',
    description:
      'Integrates somatosensory input (postcentral gyrus), spatial awareness, and visuomotor coordination.',
    color: '#34d399',
  },
  temporal: {
    displayName: 'Temporal Lobe',
    category: 'Major Cerebral Lobe',
    description:
      'Processes auditory perception, language comprehension, and declarative memory formation.',
    color: '#fbbf24',
  },
  occipital: {
    displayName: 'Occipital Lobe',
    category: 'Major Cerebral Lobe',
    description:
      'Primary visual processing center responsible for interpreting shape, color, and motion.',
    color: '#c084fc',
  },
}

const BRAIN_PART_DESCRIPTIONS: Record<string, { category: string; description: string }> = {
  Left_precentral_gyrus: {
    category: 'Frontal Lobe',
    description: 'Left primary motor cortex controlling voluntary movement of the right body.',
  },
  Right_precentral_gyrus: {
    category: 'Frontal Lobe',
    description: 'Right primary motor cortex controlling voluntary movement of the left body.',
  },
  Left_postcentral_gyrus: {
    category: 'Parietal Lobe',
    description: 'Left primary somatosensory cortex receiving touch and proprioception.',
  },
  Right_postcentral_gyrus: {
    category: 'Parietal Lobe',
    description: 'Right primary somatosensory cortex receiving touch and proprioception.',
  },
  Left_insula: {
    category: 'Insular Lobe',
    description: 'Deep cortical region involved in interoception, taste, and emotional salience.',
  },
  Right_insula: {
    category: 'Insular Lobe',
    description: 'Deep cortical region involved in interoception, taste, and emotional salience.',
  },
  Left_cingulate_gyrus: {
    category: 'Limbic Lobe',
    description: 'Medial limbic cortex supporting emotion regulation, attention, and memory.',
  },
  Right_cingulate_gyrus: {
    category: 'Limbic Lobe',
    description: 'Medial limbic cortex supporting emotion regulation, attention, and memory.',
  },
  Left_cerebellar_hemisphere: {
    category: 'Cerebellum',
    description: 'Coordinates fine motor precision, balance, and posture on the left side.',
  },
  Right_cerebellar_hemisphere: {
    category: 'Cerebellum',
    description: 'Coordinates fine motor precision, balance, and posture on the right side.',
  },
  Medulla_oblongata: {
    category: 'Brainstem',
    description: 'Lowest brainstem segment regulating autonomic breathing, heart rate, and reflexes.',
  },
  Pons: {
    category: 'Brainstem',
    description: 'Bridge-like brainstem relay between the cerebrum, cerebellum, and medulla.',
  },
  Midbrain: {
    category: 'Brainstem',
    description: 'Superior brainstem region coordinating visual/auditory reflexes and arousal.',
  },
  Corpus_callosum: {
    category: 'Deep Structures',
    description: 'Major commissural white-matter tract connecting left and right hemispheres.',
  },
  Left_cerebral_white_matter: {
    category: 'Deep Structures',
    description: 'Myelinated subcortical axon tracts of the left cerebral hemisphere.',
  },
  Right_cerebral_white_matter: {
    category: 'Deep Structures',
    description: 'Myelinated subcortical axon tracts of the right cerebral hemisphere.',
  },
  Left_thalamus: {
    category: 'Deep Structures',
    description: 'Left diencephalic relay station routing sensory and motor signals to the cortex.',
  },
  Right_thalamus: {
    category: 'Deep Structures',
    description: 'Right diencephalic relay station routing sensory and motor signals to the cortex.',
  },
}

export function inferBrainLobeKey(parentGroupName: string): BrainLobeKey | undefined {
  if (parentGroupName.includes('frontal_lobe')) return 'frontal'
  if (parentGroupName.includes('parietal_lobe')) return 'parietal'
  if (parentGroupName.includes('temporal_lobe')) return 'temporal'
  if (parentGroupName.includes('occipital_lobe')) return 'occipital'
  return undefined
}

export function inferBrainHemisphere(
  meshName: string,
  parentGroupName: string,
): 'left' | 'right' | 'midline' {
  if (meshName.startsWith('Left_') || parentGroupName.startsWith('Left_')) return 'left'
  if (meshName.startsWith('Right_') || parentGroupName.startsWith('Right_')) return 'right'
  return 'midline'
}

export function getBrainPartInfo(
  meshName: string,
  parentGroupName: string,
  selectionMode: 'lobes' | 'parts',
): AnatomyHitInfo | null {
  const lobeKey = inferBrainLobeKey(parentGroupName)
  const hemisphere = inferBrainHemisphere(meshName, parentGroupName)

  if (selectionMode === 'lobes') {
    if (!lobeKey) {
      // In Select Lobes mode, non-major-lobe regions (cerebellum, brainstem, deep structures)
      // are not part of the 4 major lobes; return their actual group/part name or null?
      // Returning null keeps Select Lobes strictly focused on the 4 major lobes.
      return null
    }
    const lobe = BRAIN_LOBE_INFO[lobeKey]
    return {
      meshName: lobeKey,
      displayName: lobe.displayName,
      category: lobe.category,
      description: lobe.description,
      lobeKey,
      hemisphere,
    }
  }

  const displayName = formatGlbName(meshName)
  const known = BRAIN_PART_DESCRIPTIONS[meshName]
  const groupDisplay = formatGlbName(parentGroupName)

  return {
    meshName,
    displayName,
    category: known?.category ?? groupDisplay,
    description:
      known?.description ?? `Anatomical brain region within ${groupDisplay}.`,
    lobeKey,
    hemisphere,
  }
}
