uniform float uTime;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform sampler2D uTexture;

varying float vRandom;
varying float vProgress;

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

    float colorMix = vProgress;
    vec3 color = mix(uColor1, uColor2, colorMix) * 3.0;

    float fadeOut = 1.0 - smoothstep(0.85, 1.0, vProgress);
    
    float twinkle = sin(uTime * 4.0 + vRandom * 20.0) * 0.2 + 0.8;
    alpha *= twinkle * fadeOut;

    gl_FragColor = vec4(color, alpha);

    #include <colorspace_fragment>
}
