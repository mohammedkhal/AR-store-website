/**
 * The real size of a binary glTF (.glb) model, read from the file itself: the box around every
 * mesh of its default scene, in metres (glTF's unit). The data test holds each offer's stated
 * size to its model with this, so a model that would show the wrong size in AR fails the build.
 */

type Vec3 = [number, number, number];
/** A 4×4 matrix in column-major order, as glTF stores it. */
type Mat4 = number[];

type GltfNode = {
  children?: number[];
  mesh?: number;
  matrix?: Mat4;
  translation?: Vec3;
  rotation?: [number, number, number, number];
  scale?: Vec3;
};

export type Gltf = {
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: GltfNode[];
  meshes?: { primitives: { attributes: { POSITION?: number } }[] }[];
  accessors?: { min?: number[]; max?: number[] }[];
};

const GLB_MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"
const HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;

/** The JSON part of a .glb file: the scene, its nodes and the bounds of every mesh. */
export function readGlbJson(bytes: Uint8Array): Gltf {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== GLB_MAGIC) throw new Error('Not a binary glTF (.glb) file');
  const length = view.getUint32(HEADER_BYTES, true);
  if (view.getUint32(HEADER_BYTES + 4, true) !== JSON_CHUNK)
    throw new Error('The .glb file does not start with its JSON chunk');
  const start = HEADER_BYTES + CHUNK_HEADER_BYTES;
  return JSON.parse(new TextDecoder().decode(bytes.subarray(start, start + length))) as Gltf;
}

const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

const at = (m: Mat4, column: number, row: number) => m[column * 4 + row] ?? 0;

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out: Mat4 = [];
  for (let column = 0; column < 4; column++)
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += at(a, k, row) * at(b, column, k);
      out.push(sum);
    }
  return out;
}

/** The node's own transform: its matrix, or translation × rotation × scale. */
function localMatrix(node: GltfNode): Mat4 {
  if (node.matrix) return node.matrix;
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx,
    2 * (x * y + z * w) * sx,
    2 * (x * z - y * w) * sx,
    0,
    2 * (x * y - z * w) * sy,
    (1 - 2 * (x * x + z * z)) * sy,
    2 * (y * z + x * w) * sy,
    0,
    2 * (x * z + y * w) * sz,
    2 * (y * z - x * w) * sz,
    (1 - 2 * (x * x + y * y)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

const transform = (m: Mat4, [x, y, z]: Vec3): Vec3 => [
  at(m, 0, 0) * x + at(m, 1, 0) * y + at(m, 2, 0) * z + at(m, 3, 0),
  at(m, 0, 1) * x + at(m, 1, 1) * y + at(m, 2, 1) * z + at(m, 3, 1),
  at(m, 0, 2) * x + at(m, 1, 2) * y + at(m, 2, 2) * z + at(m, 3, 2),
];

function corners([x0 = 0, y0 = 0, z0 = 0]: number[], [x1 = 0, y1 = 0, z1 = 0]: number[]): Vec3[] {
  return [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z): Vec3 => [x, y, z])));
}

/**
 * Width (x), height (y) and depth (z) of the scene in metres. glTF puts the front of a model
 * towards +z, so x is side to side as the viewer sees it. Exact for models whose parts are
 * turned in steps of 90°; a part turned at another angle reads slightly larger.
 */
export function modelSize(gltf: Gltf): { x: number; y: number; z: number } {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];

  const visit = (index: number, parent: Mat4) => {
    const node = gltf.nodes?.[index];
    if (!node) return;
    const world = multiply(parent, localMatrix(node));
    for (const primitive of node.mesh === undefined
      ? []
      : (gltf.meshes?.[node.mesh]?.primitives ?? [])) {
      const position = primitive.attributes.POSITION;
      const bounds = position === undefined ? undefined : gltf.accessors?.[position];
      if (!bounds?.min || !bounds.max) continue;
      for (const corner of corners(bounds.min, bounds.max)) {
        transform(world, corner).forEach((value, axis) => {
          min[axis] = Math.min(min[axis] ?? Infinity, value);
          max[axis] = Math.max(max[axis] ?? -Infinity, value);
        });
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  };

  for (const root of gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? []) visit(root, IDENTITY);
  if (!Number.isFinite(min[0])) throw new Error('The model has no mesh with positions');
  return { x: max[0] - min[0], y: max[1] - min[1], z: max[2] - min[2] };
}
