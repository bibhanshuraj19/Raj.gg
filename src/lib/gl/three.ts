/*
 * The parts of three.js this site uses: maths, shapes and the scene tree. Its renderer, which is most of
 * its weight, is left out. lib/gl/Stage.ts draws instead. Import from here, never from "three".
 */
export { Color } from "three/src/math/Color.js";
export { Euler } from "three/src/math/Euler.js";
export { Matrix3 } from "three/src/math/Matrix3.js";
export { Matrix4 } from "three/src/math/Matrix4.js";
export { Quaternion } from "three/src/math/Quaternion.js";
export { Vector2 } from "three/src/math/Vector2.js";
export { Vector3 } from "three/src/math/Vector3.js";
export { Vector4 } from "three/src/math/Vector4.js";

export { BufferAttribute } from "three/src/core/BufferAttribute.js";
export { BufferGeometry } from "three/src/core/BufferGeometry.js";
export { Object3D } from "three/src/core/Object3D.js";
export { PerspectiveCamera } from "three/src/cameras/PerspectiveCamera.js";
export { Fog } from "three/src/scenes/Fog.js";
export { Scene } from "three/src/scenes/Scene.js";
export { Group } from "three/src/objects/Group.js";
export { InstancedMesh } from "three/src/objects/InstancedMesh.js";
export { LineSegments } from "three/src/objects/LineSegments.js";
export { Mesh } from "three/src/objects/Mesh.js";
export { Points } from "three/src/objects/Points.js";
export { PointLight } from "three/src/lights/PointLight.js";
export { SpotLight } from "three/src/lights/SpotLight.js";

export { BoxGeometry } from "three/src/geometries/BoxGeometry.js";
export { CylinderGeometry } from "three/src/geometries/CylinderGeometry.js";
export { EdgesGeometry } from "three/src/geometries/EdgesGeometry.js";
export { IcosahedronGeometry } from "three/src/geometries/IcosahedronGeometry.js";
export { PlaneGeometry } from "three/src/geometries/PlaneGeometry.js";
export { RingGeometry } from "three/src/geometries/RingGeometry.js";
export { SphereGeometry } from "three/src/geometries/SphereGeometry.js";
export { TorusGeometry } from "three/src/geometries/TorusGeometry.js";
export { TubeGeometry } from "three/src/geometries/TubeGeometry.js";
export { QuadraticBezierCurve3 } from "three/src/extras/curves/QuadraticBezierCurve3.js";

export { LineBasicMaterial } from "three/src/materials/LineBasicMaterial.js";
export type { Material } from "three/src/materials/Material.js";
export { MeshBasicMaterial } from "three/src/materials/MeshBasicMaterial.js";
export { MeshPhysicalMaterial } from "three/src/materials/MeshPhysicalMaterial.js";
export { MeshStandardMaterial } from "three/src/materials/MeshStandardMaterial.js";
export { ShaderMaterial } from "three/src/materials/ShaderMaterial.js";
export { CanvasTexture } from "three/src/textures/CanvasTexture.js";
export type { Texture } from "three/src/textures/Texture.js";
export {
  AdditiveBlending,
  BackSide,
  CustomBlending,
  DoubleSide,
  MaxEquation,
  MinEquation,
  RepeatWrapping,
  SRGBColorSpace,
} from "three/src/constants.js";
