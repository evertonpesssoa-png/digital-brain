uniform vec3 uBaseColor;
uniform vec3 uFresnelColor;
uniform float uFresnelPower;
uniform float uFresnelIntensity;

// New uniforms for wet organic look
uniform float uSpecularIntensity;
uniform float uSpecularShininess;
uniform float uRoughness;
uniform vec3 uLightPosition;

// Electric glow uniforms
uniform float uTime;
uniform vec3 uElectricColor;
uniform float uElectricIntensity;
uniform float uElectricSpeed;
uniform float uElectricFrequency;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;


// Specular highlight (Blinn-Phong)
float specular(vec3 normal, vec3 viewDir, vec3 lightDir, float shininess) {
    vec3 halfVector = normalize(lightDir + viewDir);
    float specAngle = max(dot(halfVector, normal), 0.0);
    return pow(specAngle, shininess);
}

// Fresnel effect (Schlick approximation)
float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - max(dot(normal, viewDir), 0.0), power);
}

// Fake ambient occlusion based on curvature
float ambientOcclusion(vec3 normal, vec3 viewDir) {
    // Approximate AO using the normal's alignment with view
    float ao = dot(normal, viewDir);
    ao = smoothstep(0.0, 0.5, ao);
    return mix(0.6, 1.0, ao);
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    vec3 worldNormal = normalize(vWorldNormal);
    
    // Light direction (from above and slightly to the side)
    vec3 lightDir = normalize(uLightPosition - vWorldPosition);
    
    // Base diffuse lighting
    float diffuse = max(dot(worldNormal, lightDir), 0.0);
    diffuse = mix(0.3, 1.0, diffuse); // Ensure minimum lighting
    
    // Ambient occlusion for depth
    float ao = ambientOcclusion(normal, viewDir);
    
    // Base color with lighting
    vec3 color = uBaseColor * diffuse * ao;
    
    // Specular highlights for wet/slimy appearance
    float spec = specular(worldNormal, normalize(cameraPosition - vWorldPosition), lightDir, uSpecularShininess);
    
    // Add roughness variation
    float roughnessFactor = 1.0 - uRoughness;
    spec *= roughnessFactor;
    
    color += vec3(1.0) * spec * uSpecularIntensity;
    
    // Fresnel rim lighting
    float fresnelValue = fresnel(normal, viewDir, uFresnelPower);
    vec3 rimLight = uFresnelColor * fresnelValue * uFresnelIntensity;
    color += rimLight;
    
    // Additional edge glow for that glossy wet look
    float edgeGlow = pow(fresnelValue, 3.0) * 0.3;
    color += vec3(1.0) * edgeGlow;
    
    // ELECTRIC GLOW EFFECT
    // Create animated electric pulses along edges
    float electricEdge = pow(fresnelValue, 1.5);
    
    // Add traveling waves for electric effect
    float wave1 = sin(vWorldPosition.y * uElectricFrequency + uTime * uElectricSpeed) * 0.5 + 0.5;
    float wave2 = sin(vWorldPosition.x * uElectricFrequency * 1.3 - uTime * uElectricSpeed * 0.8) * 0.5 + 0.5;
    float wave3 = sin(vWorldPosition.z * uElectricFrequency * 0.7 + uTime * uElectricSpeed * 1.2) * 0.5 + 0.5;
    
    // Combine waves for complex electric pattern
    float electricPulse = wave1 * 0.5 + wave2 * 0.3 + wave3 * 0.2;
    electricPulse = pow(electricPulse, 2.0);
    
    // Sharp electric highlights
    float electricHighlight = electricEdge * electricPulse;
    electricHighlight = pow(electricHighlight, 0.8);
    
    // Add bright electric glow (this will bloom nicely)
    vec3 electricGlow = uElectricColor * electricHighlight * uElectricIntensity;
    
    // Extra bright spots for that electric spark look
    float sparkle = pow(electricHighlight, 3.0) * 2.0;
    electricGlow += vec3(1.0, 0.9, 0.8) * sparkle;
    
    color += electricGlow;
    
    gl_FragColor = vec4(color, 1.0);
}
