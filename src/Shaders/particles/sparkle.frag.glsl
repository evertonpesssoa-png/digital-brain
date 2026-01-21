uniform float uBrightness;
uniform sampler2D uTexture;
varying vec3 vColor;
varying float vColorMix;

void main() {
  vec4 particleTexture = texture2D(uTexture, gl_PointCoord);
  
  float alpha = particleTexture.r;
  
  if (alpha < 0.01) {
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center);
    if(dist > 0.5) discard;
    alpha = 1.0 - smoothstep(0.0, 0.5, dist);
    alpha = pow(alpha, 2.0);
  }
  
  vec3 finalColor = vColor * uBrightness;
  
  gl_FragColor = vec4(finalColor, alpha);
}