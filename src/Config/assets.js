const ASSETS = [
  {
    id: 'environmentMapTexture',
    type: 'cubeMap',
    path: [
      '/assets/environmentMap/px.png',
      '/assets/environmentMap/nx.png',
      '/assets/environmentMap/py.png',
      '/assets/environmentMap/ny.png',
      '/assets/environmentMap/pz.png',
      '/assets/environmentMap/nz.png',
    ],
  },
  {
    id: 'brainModel',
    type: 'gltfModelCompressed',
    path: '/assets/models/brain_c.glb',
  },
  {
    id: 'particlesTexture',
    type: 'texture',
    path: '/assets/textures/particle.jpg',
  },
];

export default ASSETS;
