/**
 * Builds a binary glTF (GLB) of a flat rug lying on the floor, textured with the
 * customer's design. Sized in real metres so AR shows it at true scale.
 * Self-contained: no 3D library needed to write the file.
 */

const FT = 0.3048

export interface RugSize {
  widthFt: number
  lengthFt: number
}

/** Reads "5 × 8 ft", "6x9 feet" or "5.5 × 8" into feet. */
export function parseSizeFt(size: string): RugSize | null {
  const m = size.match(/(\d+(?:\.\d+)?)\s*(?:ft|feet|')?\s*[×xX*by]+\s*(\d+(?:\.\d+)?)/)
  if (!m) return null
  const widthFt = Number(m[1])
  const lengthFt = Number(m[2])
  return widthFt > 0 && lengthFt > 0 ? { widthFt, lengthFt } : null
}

/**
 * @param texture PNG of the rug, fringe included at top and bottom.
 * @param bodyFraction share of the texture's height that is the rug body (the rest is fringe).
 */
export function buildRugGlb(texture: ArrayBuffer, size: RugSize, bodyFraction: number): Blob {
  const w = (size.widthFt * FT) / 2
  const l = (size.lengthFt * FT) / bodyFraction / 2 // half length, fringe included
  const y = 0.004 // a few millimetres of pile, so it never fights the floor

  // Quad on the floor, normal facing up. UV (0,0) is the texture's top-left.
  const positions = new Float32Array([-w, y, -l, w, y, -l, w, y, l, -w, y, l])
  const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0])
  const uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])
  const indices = new Uint16Array([0, 3, 2, 0, 2, 1])

  const parts = [positions, normals, uvs, indices].map(a => new Uint8Array(a.buffer))
  const image = new Uint8Array(texture)
  const offsets: number[] = []
  let length = 0
  for (const p of [...parts, image]) {
    offsets.push(length)
    length += p.byteLength
    length = (length + 3) & ~3
  }
  const bin = new Uint8Array(length)
  ;[...parts, image].forEach((p, i) => bin.set(p, offsets[i]))

  const json = {
    asset: { version: '2.0', generator: 'The Grounded Studio' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'Rug' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{
      name: 'Wool',
      pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 },
      alphaMode: 'MASK', // fringe strands have gaps between them
      alphaCutoff: 0.5,
    }],
    textures: [{ source: 0, sampler: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    images: [{ bufferView: 4, mimeType: 'image/png' }],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: offsets[0], byteLength: positions.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[1], byteLength: normals.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[2], byteLength: uvs.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[3], byteLength: indices.byteLength, target: 34963 },
      { buffer: 0, byteOffset: offsets[4], byteLength: image.byteLength },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 4, type: 'VEC3', min: [-w, y, -l], max: [w, y, l] },
      { bufferView: 1, componentType: 5126, count: 4, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: 4, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: 6, type: 'SCALAR' },
    ],
  }

  let jsonBytes = new TextEncoder().encode(JSON.stringify(json))
  const jsonPadded = (jsonBytes.byteLength + 3) & ~3
  if (jsonPadded !== jsonBytes.byteLength) {
    const padded = new Uint8Array(jsonPadded).fill(0x20)
    padded.set(jsonBytes)
    jsonBytes = padded
  }

  const total = 12 + 8 + jsonBytes.byteLength + 8 + bin.byteLength
  const out = new ArrayBuffer(total)
  const view = new DataView(out)
  view.setUint32(0, 0x46546c67, true) // "glTF"
  view.setUint32(4, 2, true)
  view.setUint32(8, total, true)
  view.setUint32(12, jsonBytes.byteLength, true)
  view.setUint32(16, 0x4e4f534a, true) // "JSON"
  new Uint8Array(out, 20, jsonBytes.byteLength).set(jsonBytes)
  const binStart = 20 + jsonBytes.byteLength
  view.setUint32(binStart, bin.byteLength, true)
  view.setUint32(binStart + 4, 0x004e4942, true) // "BIN"
  new Uint8Array(out, binStart + 8, bin.byteLength).set(bin)
  return new Blob([out], { type: 'model/gltf-binary' })
}
