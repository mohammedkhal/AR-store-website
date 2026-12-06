import { describe, expect, it } from 'vitest';
import { modelSize, readGlbJson, type Gltf } from './glb-size';

/** One mesh, a box 2 m wide, 1 m tall and 0.5 m deep, under the given root node. */
const scene = (root: NonNullable<Gltf['nodes']>[number]): Gltf => ({
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ ...root, children: [1] }, { mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [{ min: [-1, 0, -0.25], max: [1, 1, 0.25] }],
});

const close = (size: { x: number; y: number; z: number }) => ({
  x: Number(size.x.toFixed(6)),
  y: Number(size.y.toFixed(6)),
  z: Number(size.z.toFixed(6)),
});

describe('modelSize', () => {
  it('reads the box of the meshes', () => {
    expect(close(modelSize(scene({})))).toEqual({ x: 2, y: 1, z: 0.5 });
  });

  it('follows scale and translation of parent nodes', () => {
    expect(close(modelSize(scene({ scale: [0.5, 2, 1], translation: [3, 4, 5] })))).toEqual({
      x: 1,
      y: 2,
      z: 0.5,
    });
  });

  it('swaps width and depth when the model is turned a quarter round', () => {
    const quarterTurn = {
      rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] as [number, number, number, number],
    };
    expect(close(modelSize(scene(quarterTurn)))).toEqual({ x: 0.5, y: 1, z: 2 });
  });

  it('uses a node matrix when there is one', () => {
    const matrix = [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    expect(close(modelSize(scene({ matrix })))).toEqual({ x: 4, y: 1, z: 0.5 });
  });

  it('fails when nothing in the scene has a shape', () => {
    expect(() => modelSize({ scenes: [{ nodes: [] }] })).toThrow();
  });
});

describe('readGlbJson', () => {
  it('reads the JSON chunk of a .glb file', () => {
    const json = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' } }) + '  ');
    const bytes = new Uint8Array(20 + json.length);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, bytes.length, true);
    view.setUint32(12, json.length, true);
    view.setUint32(16, 0x4e4f534a, true);
    bytes.set(json, 20);
    expect(readGlbJson(bytes)).toEqual({ asset: { version: '2.0' } });
  });

  it('rejects a file that is not a .glb', () => {
    expect(() => readGlbJson(new TextEncoder().encode('not a model at all'))).toThrow();
  });
});
