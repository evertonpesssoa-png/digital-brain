varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;

void main() {
    // Transform normal to view space
    vNormal = normalize(normalMatrix * normal);
    
    // World space normal for lighting
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    
    // View space position
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    
    // World space position
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    
    gl_Position = projectionMatrix * mvPosition;
}
