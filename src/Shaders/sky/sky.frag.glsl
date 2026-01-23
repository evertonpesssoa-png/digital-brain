uniform float uTime;
uniform float uOpacity;
uniform vec3 uTint;
varying vec2 vUv;
varying vec3 vPosition;

float hash3D(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);

    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

    float n000 = hash3D(i);
    float n100 = hash3D(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash3D(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash3D(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash3D(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash3D(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash3D(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash3D(i + vec3(1.0, 1.0, 1.0));

    return mix(
        mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
        mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
        f.z
    );
}

float clouds3D(vec3 p) {
    return noise3D(p) * 0.625 + noise3D(p * 2.0) * 0.375;
}

void main() {
    vec3 pos = vPosition;

    vec3 timeOffset1 = vec3(uTime * 0.05, uTime * -0.02, uTime * 0.03);
    vec3 timeOffset2 = vec3(uTime * 0.02, uTime * 0.01, -uTime * 0.015);

    vec3 p1 = pos * 3.5 + timeOffset1;
    float cloudVal = clouds3D(p1);

    cloudVal = smoothstep(0.3, 0.7, cloudVal);

    float heightFactor = pos.y * 0.5 + 0.5;

    vec3 lightBlue = uTint + vec3(0.1, 0.15, 0.2);
    vec3 color = mix(uTint, lightBlue, cloudVal * 0.5 + heightFactor * 0.3);

    float distSq = dot(pos.xz, pos.xz);
    float edgeMask = smoothstep(0.01, 0.25, distSq);

    float alpha = cloudVal * uOpacity * edgeMask;

    gl_FragColor = vec4(color, alpha);
}
