uniform vec3 uBaseColor;
uniform vec3 uFresnelColor;
uniform float uFresnelPower;
uniform float uFresnelIntensity;

uniform float uSpecularIntensity;
uniform float uSpecularShininess;
uniform float uRoughness;
uniform vec3 uLightPosition;

uniform float uTime;
uniform vec3 uElectricColor;
uniform float uElectricIntensity;
uniform float uElectricSpeed;
uniform float uElectricFrequency;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;

float specular(vec3 normal, vec3 viewDir, vec3 lightDir, float shininess) {
    vec3 halfVector = normalize(lightDir + viewDir);
    float specAngle = max(dot(halfVector, normal), 0.0);
    return pow(specAngle, shininess);
}

float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - max(dot(normal, viewDir), 0.0), power);
}

float ambientOcclusion(vec3 normal, vec3 viewDir) {
    float ao = dot(normal, viewDir);
    ao = smoothstep(0.0, 0.5, ao);
    return mix(0.6, 1.0, ao);
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    vec3 worldNormal = normalize(vWorldNormal);

    vec3 lightDir = normalize(uLightPosition - vWorldPosition);

    float diffuse = max(dot(worldNormal, lightDir), 0.0);
    diffuse = mix(0.3, 1.0, diffuse);

    float ao = ambientOcclusion(normal, viewDir);

    vec3 color = uBaseColor * diffuse * ao;

    float spec = specular(worldNormal, normalize(cameraPosition - vWorldPosition), lightDir, uSpecularShininess);

    float roughnessFactor = 1.0 - uRoughness;
    spec *= roughnessFactor;

    color += vec3(1.0) * spec * uSpecularIntensity;

    float fresnelValue = fresnel(normal, viewDir, uFresnelPower);
    vec3 rimLight = uFresnelColor * fresnelValue * uFresnelIntensity;
    color += rimLight;

    float edgeGlow = pow(fresnelValue, 3.0) * 0.3;
    color += vec3(1.0) * edgeGlow;

    float electricEdge = pow(fresnelValue, 1.5);

    float wave1 = sin(vWorldPosition.y * uElectricFrequency + uTime * uElectricSpeed) * 0.5 + 0.5;
    float wave2 = sin(vWorldPosition.x * uElectricFrequency * 1.3 - uTime * uElectricSpeed * 0.8) * 0.5 + 0.5;
    float wave3 = sin(vWorldPosition.z * uElectricFrequency * 0.7 + uTime * uElectricSpeed * 1.2) * 0.5 + 0.5;

    float electricPulse = wave1 * 0.5 + wave2 * 0.3 + wave3 * 0.2;
    electricPulse = pow(electricPulse, 2.0);

    float electricHighlight = electricEdge * electricPulse;
    electricHighlight = pow(electricHighlight, 0.8);

    vec3 electricGlow = uElectricColor * electricHighlight * uElectricIntensity;

    float sparkle = pow(electricHighlight, 3.0) * 2.0;
    electricGlow += vec3(1.0, 0.9, 0.8) * sparkle;

    color += electricGlow;

    gl_FragColor = vec4(color, 1.0);
}
