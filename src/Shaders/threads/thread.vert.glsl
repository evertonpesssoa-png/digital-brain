uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;

attribute float aProgress;
attribute float aSpeed;
attribute float aRandom;
attribute float aSize;

varying float vRandom;
varying float vProgress;

void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;

    gl_Position = projectedPosition;
    
    float pulse = sin(uTime * 2.0 + aRandom * 6.28) * 0.3 + 0.7;
    float sizeVariation = aSize * pulse;
    
    gl_PointSize = uSize * sizeVariation * uPixelRatio;
    gl_PointSize *= (2.0 / -viewPosition.z);
    gl_PointSize = max(gl_PointSize, 1.0);

    vRandom = aRandom;
    vProgress = aProgress;
}
