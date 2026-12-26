`three.js` is [Three.js](https://threejs.org) 0.188.0 (MIT license), bundled with only the parts `js/world.js` uses.

To rebuild it, install `three` and `esbuild` in an empty folder, save the first line below as `entry.js`, then run the second:

    export { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Fog, HemisphereLight, DirectionalLight, Mesh, Group, Points, BufferGeometry, Float32BufferAttribute, MeshLambertMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, IcosahedronGeometry, DodecahedronGeometry, OctahedronGeometry, TorusGeometry, SphereGeometry, RingGeometry, ExtrudeGeometry, Shape, Matrix4, Vector3, Color, Quaternion, Euler, Sprite, SpriteMaterial, CanvasTexture, AdditiveBlending, PCFShadowMap, SRGBColorSpace, DoubleSide } from 'three';
    npx esbuild entry.js --bundle --format=esm --minify --legal-comments=inline --target=es2022 --outfile=three.js
