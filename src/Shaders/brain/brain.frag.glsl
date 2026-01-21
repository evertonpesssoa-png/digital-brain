uniform vec3 uBaseColor;
uniform vec3 uFresnelColor;
uniform float uFresnelPower;
uniform float uFresnelIntensity;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), uFresnelPower);
    
    vec3 color = mix(uBaseColor, uFresnelColor, fresnel * uFresnelIntensity);
    
    color += uFresnelColor * fresnel * uFresnelIntensity * 0.5;
    
    gl_FragColor = vec4(color, 1.0);
}
