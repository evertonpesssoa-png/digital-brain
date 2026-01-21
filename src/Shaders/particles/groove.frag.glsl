uniform float uTime;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform sampler2D uTexture;

varying float vRandom;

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

    float colorMix = sin(vRandom * 6.28 + uTime) * 0.5 + 0.5;
    vec3 color = mix(uColor1, uColor2, colorMix) * 2.5;

    float twinkle = sin(uTime * 3.0 + vRandom * 20.0) * 0.3 + 0.7;
    alpha *= twinkle;

    gl_FragColor = vec4(color, alpha);

    #include <colorspace_fragment>
}
