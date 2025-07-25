/**
 * Day/Night cycle shader implementation
 * 
 * This shader creates a realistic day/night terminator on the Earth globe by:
 * 1. Taking the sun's position in space and the globe's rotation
 * 2. Calculating how much sunlight hits each point on the surface
 * 3. Blending between day and night textures based on illumination
 * 
 * The shader accounts for the globe's current orientation so that the day/night
 * boundary moves correctly as the user rotates the view.
 */
export const dayNightShader = {
  /**
   * Vertex Shader
   * 
   * Prepares vertex data for the fragment shader by:
   * - Transforming vertex normal to view space for lighting calculations
   * - Passing through UV coordinates for texture sampling
   * - Computing final vertex position in clip space
   */
  vertexShader: `
    varying vec3 vNormal;    // Surface normal in view space (for lighting) vec3 is a 3D vector, vNormal is the surface normal
    varying vec2 vUv;        // Texture coordinates (for day/night textures) vec2 is a 2D vector, vUv is the texture coordinates
    
    void main() {
      // Transform normal to view space and normalize for consistent lighting
      vNormal = normalize(normalMatrix * normal);
      // Pass through UV coordinates unchanged for texture sampling
      // uv is the texture coordinates
      vUv = uv;
      // Transform vertex to final screen position
      // each vertex has a position, and we need to transform it to the final screen position
      // vec4 is a 4D vector, 1.0 is the w component
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  
  /**
   * Fragment Shader
   * 
   * Creates the day/night effect by:
   * 1. Converting sun position from polar to cartesian coordinates
   * 2. Applying globe rotation to account for current view orientation
   * 3. Calculating how much sunlight hits each surface point
   * 4. Smoothly blending between day and night textures
   */
  fragmentShader: `
    #define PI 3.141592653589793
    
    // Input textures and parameters
    uniform sampler2D dayTexture;     // Earth during daytime, sampler2D is a 2D texture
    uniform sampler2D nightTexture;   // Earth during nighttime (city lights), sampler2D is a 2D texture
    uniform vec2 sunPosition;         // Sun's longitude and latitude, vec2 is a 2D vector
    uniform vec2 globeRotation;       // Current globe rotation (lng, lat), vec2 is a 2D vector
    
    // Data from vertex shader
    varying vec3 vNormal;             // Surface normal at this fragment
    varying vec2 vUv;                 // Texture coordinates for this fragment

    /**
     * Convert degrees to radians
     * toRad is a function that converts degrees to radians
     * a is the angle in degrees
     * PI is the ratio of the circumference of a circle to its diameter
     * 180.0 is the number of degrees in a half circle
     */
    float toRad(in float a) {
      return a * PI / 180.0;
    }

    /**
     * Convert polar coordinates (longitude, latitude) to 3D cartesian coordinates
     * This transforms spherical coordinates into a 3D direction vector
     * 
     * @param c [longitude, latitude] in degrees
     * @return 3D unit vector pointing in that direction
     */
    vec3 Polar2Cartesian(in vec2 c) { // [lng, lat]
      float theta = toRad(90.0 - c.x);  // Convert longitude to spherical theta
      float phi = toRad(90.0 - c.y);    // Convert latitude to spherical phi
      return vec3( // Convert to cartesian coordinates
        sin(phi) * cos(theta),  // x component
        cos(phi),               // y component  
        sin(phi) * sin(theta)   // z component
      );
    }

    void main() {
      // Convert globe rotation to radians for matrix calculations
      float invLon = toRad(globeRotation.x);   // Longitude rotation
      float invLat = -toRad(globeRotation.y);  // Latitude rotation (inverted)
      
      /**
       * Create rotation matrices to account for globe's current orientation
       * This ensures the day/night terminator moves correctly as user rotates the view
       */
      
      // Rotation around X-axis (latitude adjustment)
      mat3 rotX = mat3(
        1, 0, 0,
        0, cos(invLat), -sin(invLat),
        0, sin(invLat), cos(invLat)
      );
      
      // Rotation around Y-axis (longitude adjustment)  
      mat3 rotY = mat3(
        cos(invLon), 0, sin(invLon),
        0, 1, 0,
        -sin(invLon), 0, cos(invLon)
      );
      
      /**
       * Calculate the sun's direction in the current globe coordinate system
       * 1. Convert sun position from polar to cartesian
       * 2. Apply rotations to match current globe orientation
       */
      vec3 rotatedSunDirection = rotX * rotY * Polar2Cartesian(sunPosition);
      
      /**
       * Calculate lighting intensity using the dot product
       * - When surface normal points toward sun: intensity = 1 (full daylight)
       * - When surface normal points away from sun: intensity = -1 (full night)
       * - When perpendicular: intensity = 0 (terminator line)
       */
      float intensity = dot(normalize(vNormal), normalize(rotatedSunDirection));
      
      // Sample the day and night textures at current fragment's UV coordinates
      vec4 dayColor = texture2D(dayTexture, vUv);
      vec4 nightColor = texture2D(nightTexture, vUv);
      
      /**
       * Create smooth transition between day and night
       * smoothstep creates a smooth S-curve between -0.1 and 0.1
       * This gives a realistic soft terminator instead of a hard line
       * - intensity < -0.1: blendFactor = 0 (full night)
       * - intensity > 0.1:  blendFactor = 1 (full day)  
       * - between: smooth transition (twilight zone)
       */
      float blendFactor = smoothstep(-0.1, 0.1, intensity);
      
      // Mix day and night textures based on calculated blend factor
      gl_FragColor = mix(nightColor, dayColor, blendFactor);
    }
  `
}; 