uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform sampler2D uTexture;
attribute float aRandom;
attribute vec3 aColor;

varying vec3 vColor;
varying vec2 vUv;
varying float vColorMix;

void main() {
  vColor = aColor;
  vColorMix = aRandom;
  
  vec3 pos = position;
  pos.y += sin(uTime * 0.5 + aRandom * 10.0) * 0.1;
  pos.x += cos(uTime * 0.3 + aRandom * 8.0) * 0.05;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  float twinkle = sin(uTime * 5.0 + aRandom * 50.0) * 0.5 + 0.5;
  twinkle = pow(twinkle, 3.0);

  float size = (uSize + twinkle * 4.0 * uSize) * uPixelRatio;
  size *= (20.0 / -mvPosition.z);

  gl_PointSize = size;
  gl_Position = projectionMatrix * mvPosition;
}