/**
 * Afreh Technologies — Zero-Dependency Instant WebGL 3D STL & Drone Simulator
 * Renders the Simplex Quad CAD frame with procedural 4x brushless motors,
 * counter-rotating 3-blade cinewhoop propellers, translucent prop-blur discs,
 * and gentle hover flight simulation.
 */
(function () {
  function initStlViewer() {
    const stage = document.getElementById('stl-viewer-stage');
    if (!stage) return;

    const overlay = document.getElementById('stl-viewer-overlay');
    const overlayText = document.getElementById('stl-overlay-text');
    const btnMotors = document.getElementById('stl-btn-motors');
    const btnRotate = document.getElementById('stl-btn-rotate');
    const btnWireframe = document.getElementById('stl-btn-wireframe');
    const btnReset = document.getElementById('stl-btn-reset');

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    stage.appendChild(canvas);

    let isWebGL2 = true;
    let gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!gl) {
      isWebGL2 = false;
      gl = canvas.getContext('webgl', { antialias: true, alpha: true }) ||
           canvas.getContext('experimental-webgl', { antialias: true, alpha: true });
    }

    if (!gl) {
      if (overlayText) {
        overlayText.innerHTML = 'Interactive 3D preview requires WebGL. You can still download the <strong>Simplex Quad STL</strong> file directly.';
      }
      return;
    }

    const derivExt = !isWebGL2 ? gl.getExtension('OES_standard_derivatives') : null;

    // -----------------------------------------------------------------------
    // Shaders (Studio 3-Point CAD Lighting + Per-Part Color & Opacity)
    // -----------------------------------------------------------------------
    const meshVS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec3 aPos;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      out vec3 vWorldPos;
      void main() {
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    ` : `
      precision highp float;
      attribute vec3 aPos;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `;

    const meshFS = isWebGL2 ? `#version 300 es
      precision highp float;
      in vec3 vWorldPos;
      uniform vec3 uCameraPos;
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uMetal;
      uniform int uWireframe;
      out vec4 fragColor;
      void main() {
        if (uWireframe == 1) {
          fragColor = vec4(0.22, 0.74, 0.97, 0.92);
          return;
        }
        vec3 dx = dFdx(vWorldPos);
        vec3 dy = dFdy(vWorldPos);
        vec3 N = normalize(cross(dx, dy));
        if (!gl_FrontFacing) N = -N;

        vec3 V = normalize(uCameraPos - vWorldPos);
        vec3 L1 = normalize(vec3(0.6, 0.9, 0.55));
        vec3 L2 = normalize(vec3(-0.7, 0.4, -0.5));
        vec3 L3 = normalize(vec3(0.0, -0.6, -0.8));

        float d1 = max(dot(N, L1), 0.0);
        float d2 = max(dot(N, L2), 0.0);
        float d3 = max(dot(N, L3), 0.0);

        vec3 H1 = normalize(L1 + V);
        float spec = pow(max(dot(N, H1), 0.0), mix(36.0, 64.0, uMetal)) * mix(0.45, 0.85, uMetal);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;

        vec3 ambient = uColor * 0.30 + vec3(0.03, 0.06, 0.12);
        vec3 col = ambient
                 + uColor * (d1 * 0.78)
                 + vec3(0.18, 0.78, 0.98) * (d2 * 0.30)
                 + vec3(0.15, 0.39, 0.92) * (d3 * 0.24)
                 + vec3(0.92, 0.97, 1.0) * spec
                 + vec3(0.22, 0.74, 0.97) * fresnel;

        col = col / (col + vec3(0.75)) * 1.45;
        fragColor = vec4(clamp(col, 0.0, 1.0), uAlpha);
      }
    ` : `
      ${derivExt ? '#extension GL_OES_standard_derivatives : enable' : ''}
      precision highp float;
      varying vec3 vWorldPos;
      uniform vec3 uCameraPos;
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uMetal;
      uniform int uWireframe;
      void main() {
        if (uWireframe == 1) {
          gl_FragColor = vec4(0.22, 0.74, 0.97, 0.92);
          return;
        }
        ${derivExt
          ? 'vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos))); if (!gl_FrontFacing) N = -N;'
          : 'vec3 N = normalize(vWorldPos + vec3(0.0, 40.0, 0.0));'}
        vec3 V = normalize(uCameraPos - vWorldPos);
        vec3 L1 = normalize(vec3(0.6, 0.9, 0.55));
        vec3 L2 = normalize(vec3(-0.7, 0.4, -0.5));
        float d1 = max(dot(N, L1), 0.0);
        float d2 = max(dot(N, L2), 0.0);
        vec3 H1 = normalize(L1 + V);
        float spec = pow(max(dot(N, H1), 0.0), 36.0) * 0.45;
        vec3 col = uColor * (0.32 + d1 * 0.75) + vec3(0.2, 0.75, 0.98) * (d2 * 0.30) + vec3(0.9, 0.96, 1.0) * spec;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), uAlpha);
      }
    `;

    const gridVS = isWebGL2 ? `#version 300 es
      precision mediump float;
      in vec3 aPos;
      uniform mat4 uMVP;
      void main() { gl_Position = uMVP * vec4(aPos, 1.0); }
    ` : `
      precision mediump float;
      attribute vec3 aPos;
      uniform mat4 uMVP;
      void main() { gl_Position = uMVP * vec4(aPos, 1.0); }
    `;

    const gridFS = isWebGL2 ? `#version 300 es
      precision mediump float;
      out vec4 fragColor;
      void main() { fragColor = vec4(0.22, 0.52, 0.82, 0.22); }
    ` : `
      precision mediump float;
      void main() { gl_FragColor = vec4(0.22, 0.52, 0.82, 0.22); }
    `;

    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }

    function createProgram(vsSrc, fsSrc) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }

    const meshProg = createProgram(meshVS, meshFS);
    const gridProg = createProgram(gridVS, gridFS);

    // -----------------------------------------------------------------------
    // 4x4 Matrix Helpers
    // -----------------------------------------------------------------------
    function mat4Perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    }

    function mat4LookAt(eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1
      ]);
    }

    function mat4Multiply(a, b) {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return out;
    }

    function mat4Translate(x, y, z) {
      return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        x, y, z, 1
      ]);
    }

    function mat4RotateX(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return new Float32Array([
        1, 0, 0, 0,
        0, c, s, 0,
        0, -s, c, 0,
        0, 0, 0, 1
      ]);
    }

    function mat4RotateY(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return new Float32Array([
        c, 0, -s, 0,
        0, 1, 0, 0,
        s, 0, c, 0,
        0, 0, 0, 1
      ]);
    }

    function mat4RotateZ(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return new Float32Array([
        c, s, 0, 0,
        -s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ]);
    }

    // -----------------------------------------------------------------------
    // Procedural Geometry Builders (Motors, 3-Blade Propellers, Blur Discs)
    // -----------------------------------------------------------------------
    function createPart(verts) {
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      return { vbo, count: verts.length / 3 };
    }

    function pushCylinder(out, rBot, rTop, yBot, yTop, segs) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);

        // Side wall (2 tris)
        out.push(
          rBot * c0, yBot, rBot * s0,
          rBot * c1, yBot, rBot * s1,
          rTop * c1, yTop, rTop * s1,
          rBot * c0, yBot, rBot * s0,
          rTop * c1, yTop, rTop * s1,
          rTop * c0, yTop, rTop * s0
        );
        // Top cap
        out.push(
          0, yTop, 0,
          rTop * c1, yTop, rTop * s1,
          rTop * c0, yTop, rTop * s0
        );
        // Bottom cap
        out.push(
          0, yBot, 0,
          rBot * c0, yBot, rBot * s0,
          rBot * c1, yBot, rBot * s1
        );
      }
    }

    function buildMotorBase() {
      const v = [];
      pushCylinder(v, 8.2, 8.2, 0.0, 2.2, 24);  // Lower anodized flange
      pushCylinder(v, 7.6, 8.4, 4.6, 9.2, 24);  // Brushless rotor bell
      return createPart(v);
    }

    function buildMotorCopper() {
      const v = [];
      pushCylinder(v, 7.2, 7.2, 2.1, 4.7, 24);  // Copper stator winding
      return createPart(v);
    }

    function buildMotorShaft() {
      const v = [];
      pushCylinder(v, 3.2, 2.5, 9.2, 11.4, 18); // Prop adapter collar
      pushCylinder(v, 2.2, 1.4, 11.4, 13.6, 16); // Lock nut dome
      return createPart(v);
    }

    function buildPropeller(pitchSign) {
      const v = [];
      // Central hub
      pushCylinder(v, 4.6, 4.2, 0.0, 2.8, 20);

      // 3 pitched cinewhoop airfoil blades (radius = 34.5mm fits inside ~38mm inner duct)
      const bladeCount = 3;
      const stations = [
        { r: 4.0,  chord: 4.4,  pitch: 0.44 * pitchSign, thick: 1.1 },
        { r: 12.0, chord: 8.6,  pitch: 0.36 * pitchSign, thick: 1.0 },
        { r: 22.0, chord: 10.2, pitch: 0.28 * pitchSign, thick: 0.85 },
        { r: 30.5, chord: 8.2,  pitch: 0.22 * pitchSign, thick: 0.7 },
        { r: 34.5, chord: 3.6,  pitch: 0.18 * pitchSign, thick: 0.55 }
      ];

      function bladePt(angle, r, alongChord, yOff) {
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const lx = r;
        const lz = alongChord;
        return [
          lx * ca - lz * sa,
          1.4 + yOff,
          lx * sa + lz * ca
        ];
      }

      for (let b = 0; b < bladeCount; b++) {
        const ang = (b / bladeCount) * Math.PI * 2;
        for (let s = 0; s < stations.length - 1; s++) {
          const st0 = stations[s];
          const st1 = stations[s + 1];

          const w0 = st0.chord * 0.5, dy0 = Math.sin(st0.pitch) * w0;
          const w1 = st1.chord * 0.5, dy1 = Math.sin(st1.pitch) * w1;

          const p0LT = bladePt(ang, st0.r, -w0,  dy0 + st0.thick * 0.5);
          const p0RT = bladePt(ang, st0.r,  w0, -dy0 + st0.thick * 0.5);
          const p1LT = bladePt(ang, st1.r, -w1,  dy1 + st1.thick * 0.5);
          const p1RT = bladePt(ang, st1.r,  w1, -dy1 + st1.thick * 0.5);

          const p0LB = bladePt(ang, st0.r, -w0,  dy0 - st0.thick * 0.5);
          const p0RB = bladePt(ang, st0.r,  w0, -dy0 - st0.thick * 0.5);
          const p1LB = bladePt(ang, st1.r, -w1,  dy1 - st1.thick * 0.5);
          const p1RB = bladePt(ang, st1.r,  w1, -dy1 - st1.thick * 0.5);

          // Top surface
          v.push(...p0LT, ...p1LT, ...p1RT, ...p0LT, ...p1RT, ...p0RT);
          // Bottom surface
          v.push(...p0LB, ...p1RB, ...p1LB, ...p0LB, ...p0RB, ...p1RB);
          // Leading & trailing edges
          v.push(...p0LT, ...p0LB, ...p1LB, ...p0LT, ...p1LB, ...p1LT);
          v.push(...p0RT, ...p1RB, ...p0RB, ...p0RT, ...p1RT, ...p1RB);
        }
      }
      return createPart(v);
    }

    function buildPropBlurDisc() {
      const v = [];
      const segs = 40;
      const rIn = 5.5, rOut = 34.8, y = 1.4;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        v.push(
          rIn * c0, y, rIn * s0,
          rOut * c0, y, rOut * s0,
          rOut * c1, y, rOut * s1,
          rIn * c0, y, rIn * s0,
          rOut * c1, y, rOut * s1,
          rIn * c1, y, rIn * s1
        );
      }
      return createPart(v);
    }

    function pushBox(out, x0, y0, z0, x1, y1, z1) {
      // 6 faces (12 triangles)
      // Top (y1)
      out.push(x0,y1,z0, x0,y1,z1, x1,y1,z1, x0,y1,z0, x1,y1,z1, x1,y1,z0);
      // Bottom (y0)
      out.push(x0,y0,z0, x1,y0,z1, x0,y0,z1, x0,y0,z0, x1,y0,z0, x1,y0,z1);
      // Front (z1)
      out.push(x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y0,z1, x1,y1,z1, x0,y1,z1);
      // Back (z0)
      out.push(x0,y0,z0, x1,y1,z0, x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0);
      // Right (x1)
      out.push(x1,y0,z0, x1,y1,z1, x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1);
      // Left (x0)
      out.push(x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y0,z0, x0,y1,z1, x0,y1,z0);
    }

    function pushBoxRotatedY(out, cx, y0, cz, sx, sy, sz, rad) {
      const ca = Math.cos(rad), sa = Math.sin(rad);
      const hx = sx * 0.5, hz = sz * 0.5, y1 = y0 + sy;
      function pt(lx, y, lz) {
        return [cx + lx * ca - lz * sa, y, cz + lx * sa + lz * ca];
      }
      const b0 = pt(-hx, y0, -hz), b1 = pt(hx, y0, -hz), b2 = pt(hx, y0, hz), b3 = pt(-hx, y0, hz);
      const t0 = pt(-hx, y1, -hz), t1 = pt(hx, y1, -hz), t2 = pt(hx, y1, hz), t3 = pt(-hx, y1, hz);
      out.push(...t0,...t3,...t2, ...t0,...t2,...t1);
      out.push(...b0,...b1,...b2, ...b0,...b2,...b3);
      out.push(...b3,...b2,...t2, ...b3,...t2,...t3);
      out.push(...b0,...t1,...b1, ...b0,...t0,...t1);
      out.push(...b1,...t2,...b2, ...b1,...t1,...t2);
      out.push(...b0,...b3,...t3, ...b0,...t3,...t0);
    }

    function pushTube(out, pts, radius, radialSegs) {
      const rings = [];
      for (let i = 0; i < pts.length; i++) {
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(pts.length - 1, i + 1)];
        let tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1], tz = pNext[2] - pPrev[2];
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen; ty /= tLen; tz /= tLen;

        // Reference up vector
        let ux = 0, uy = 1, uz = 0;
        if (Math.abs(ty) > 0.92) { ux = 1; uy = 0; uz = 0; }
        // Right = normalize(cross(T, U))
        let rx = ty * uz - tz * uy, ry = tz * ux - tx * uz, rz = tx * uy - ty * ux;
        const rLen = Math.hypot(rx, ry, rz) || 1;
        rx /= rLen; ry /= rLen; rz /= rLen;
        // Binormal = cross(R, T)
        const bx = ry * tz - rz * ty, by = rz * tx - rx * tz, bz = rx * ty - ry * tx;

        const ring = [];
        for (let j = 0; j < radialSegs; j++) {
          const a = (j / radialSegs) * Math.PI * 2;
          const ca = Math.cos(a) * radius, sa = Math.sin(a) * radius;
          ring.push([
            pts[i][0] + rx * ca + bx * sa,
            pts[i][1] + ry * ca + by * sa,
            pts[i][2] + rz * ca + bz * sa
          ]);
        }
        rings.push(ring);
      }
      for (let i = 0; i < rings.length - 1; i++) {
        const r0 = rings[i], r1 = rings[i + 1];
        for (let j = 0; j < radialSegs; j++) {
          const jn = (j + 1) % radialSegs;
          out.push(
            ...r0[j], ...r1[j], ...r1[jn],
            ...r0[j], ...r1[jn], ...r0[jn]
          );
        }
      }
    }

    function sampleCubicBezier(p0, p1, p2, p3, steps) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, mt = 1 - t;
        const w0 = mt * mt * mt, w1 = 3 * mt * mt * t, w2 = 3 * mt * t * t, w3 = t * t * t;
        pts.push([
          w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0],
          w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1],
          w0 * p0[2] + w1 * p1[2] + w2 * p2[2] + w3 * p3[2]
        ]);
      }
      return pts;
    }

    // Center Flight Controller Stack Origin (centered between the 4 ducts)
    const FC_X = 4.0;
    const FC_Z = 0.0;

    function buildFlightControllerStack() {
      const escBoard = [];
      const fcBoard = [];
      const icChips = [];
      const goldPads = [];
      const silverParts = [];
      const ledGreen = [];
      const ledBlue = [];

      // 4-in-1 ESC PCB (bottom board, 28x28mm, y = 4.8..6.4)
      pushBox(escBoard, FC_X - 14, 4.8, FC_Z - 14, FC_X + 14, 6.4, FC_Z + 14);
      // 12 MOSFET power chips around ESC edges
      for (let i = -1; i <= 1; i++) {
        pushBox(icChips, FC_X + 7.5, 6.4, FC_Z + i * 5.2 - 1.6, FC_X + 11.2, 7.2, FC_Z + i * 5.2 + 1.6);
        pushBox(icChips, FC_X - 11.2, 6.4, FC_Z + i * 5.2 - 1.6, FC_X - 7.5, 7.2, FC_Z + i * 5.2 + 1.6);
      }

      // Flight Controller PCB (top board, 26x26mm, y = 9.8..11.4)
      pushBox(fcBoard, FC_X - 13, 9.8, FC_Z - 13, FC_X + 13, 11.4, FC_Z + 13);

      // STM32 MCU rotated 45 deg in center of FC
      pushBoxRotatedY(icChips, FC_X, 11.4, FC_Z, 8.2, 1.3, 8.2, Math.PI / 4);
      // IMU Gyroscope & OSD chips
      pushBox(icChips, FC_X + 6.0, 11.4, FC_Z - 4.0, FC_X + 9.6, 12.4, FC_Z - 0.5);
      pushBox(icChips, FC_X - 9.5, 11.4, FC_Z + 2.0, FC_X - 5.5, 12.3, FC_Z + 5.8);
      // Black electrolytic filter capacitor at rear of ESC
      pushBox(icChips, FC_X - 17.8, 5.0, FC_Z - 2.6, FC_X - 13.8, 10.2, FC_Z + 2.6);

      // Silver USB-C port on side edge of FC + 4x stainless top nuts + ESC-FC interconnect header
      pushBox(silverParts, FC_X - 4.5, 11.4, FC_Z + 9.2, FC_X + 4.5, 14.3, FC_Z + 13.8);
      pushBox(silverParts, FC_X - 5.5, 6.4, FC_Z - 12.6, FC_X + 5.5, 9.8, FC_Z - 10.4); // FC-ESC ribbon header

      // 4x Brass M2 Standoffs (20x20mm pattern) & gold solder pads
      const standoffOffsets = [[-10, -10], [10, -10], [-10, 10], [10, 10]];
      for (const [ox, oz] of standoffOffsets) {
        const sx = FC_X + ox, sz = FC_Z + oz;
        // Standoff pillar (y = 2.4..13.0)
        const cyl = [];
        pushCylinder(cyl, 1.5, 1.5, 2.4, 12.2, 12);
        for (let k = 0; k < cyl.length; k += 3) {
          goldPads.push(cyl[k] + sx, cyl[k + 1], cyl[k + 2] + sz);
        }
        // Top silver lock nut
        const nut = [];
        pushCylinder(nut, 2.0, 1.8, 12.2, 13.5, 6);
        for (let k = 0; k < nut.length; k += 3) {
          silverParts.push(nut[k] + sx, nut[k + 1], nut[k + 2] + sz);
        }
      }

      // Gold solder pad strips on FC perimeter
      for (let i = -3; i <= 3; i++) {
        pushBox(goldPads, FC_X + i * 2.4 - 0.6, 11.4, FC_Z - 12.2, FC_X + i * 2.4 + 0.6, 11.65, FC_Z - 10.5);
        pushBox(goldPads, FC_X + i * 2.4 - 0.6, 11.4, FC_Z + 10.5, FC_X + i * 2.4 + 0.6, 11.65, FC_Z + 12.2);
      }

      // Status LEDs on FC top
      pushBox(ledGreen, FC_X + 7.2, 11.4, FC_Z + 6.5, FC_X + 9.2, 12.2, FC_Z + 8.5);
      pushBox(ledBlue,  FC_X + 4.2, 11.4, FC_Z + 6.5, FC_X + 6.2, 12.2, FC_Z + 8.5);

      return {
        escBoard: createPart(escBoard),
        fcBoard: createPart(fcBoard),
        icChips: createPart(icChips),
        goldPads: createPart(goldPads),
        silverParts: createPart(silverParts),
        ledGreen: createPart(ledGreen),
        ledBlue: createPart(ledBlue)
      };
    }

    function buildWiringHarness(mounts) {
      const wireDark = [];
      const wireCyan = [];
      const wireRed = [];
      const xt30Yellow = [];

      // 3-phase motor wires (3 parallel silicone cables per motor from ESC pads to motor base)
      const phaseBuckets = [wireDark, wireCyan, wireDark];
      for (let i = 0; i < mounts.length; i++) {
        const m = mounts[i];
        const sx = m.x > FC_X ? 1 : -1;
        const sz = m.z > FC_Z ? 1 : -1;

        // Direction from ESC to motor & perpendicular vector for 3 parallel wires
        const dx = m.x - FC_X, dz = m.z - FC_Z;
        const len = Math.hypot(dx, dz) || 1;
        const px = -dz / len, pz = dx / len;

        for (let w = -1; w <= 1; w++) {
          const spread = w * 2.2;
          const p0 = [FC_X + sx * 12.5 + px * spread * 0.7, 6.2, FC_Z + sz * 9.5 + pz * spread * 0.7];
          const p1 = [FC_X + dx * 0.36 + px * spread, 5.2, FC_Z + dz * 0.36 + pz * spread];
          const p2 = [FC_X + dx * 0.72 + px * spread * 0.9, 5.6, FC_Z + dz * 0.72 + pz * spread * 0.9];
          const p3 = [m.x - (dx / len) * 6.8 + px * spread * 0.45, m.y + 1.5, m.z - (dz / len) * 6.8 + pz * spread * 0.45];

          const curve = sampleCubicBezier(p0, p1, p2, p3, 14);
          pushTube(phaseBuckets[w + 1], curve, 0.78, 7);
        }
      }

      // Main Battery Power Pigtail (14AWG Red + and Black - silicone cables + Yellow XT30 plug at rear)
      const pwrRedCurve = sampleCubicBezier(
        [FC_X - 13.5, 6.0, FC_Z - 4.5],
        [FC_X - 24.0, 5.4, FC_Z - 6.5],
        [FC_X - 36.0, 6.4, FC_Z - 5.2],
        [FC_X - 46.5, 7.6, FC_Z - 2.4],
        12
      );
      const pwrBlkCurve = sampleCubicBezier(
        [FC_X - 13.5, 6.0, FC_Z + 4.5],
        [FC_X - 24.0, 5.4, FC_Z + 6.5],
        [FC_X - 36.0, 6.4, FC_Z + 5.2],
        [FC_X - 46.5, 7.6, FC_Z + 2.4],
        12
      );
      pushTube(wireRed, pwrRedCurve, 1.35, 8);
      pushTube(wireDark, pwrBlkCurve, 1.35, 8);

      // Yellow XT30 battery connector housing
      pushBox(xt30Yellow, FC_X - 55.5, 4.8, FC_Z - 4.8, FC_X - 45.5, 10.6, FC_Z + 4.8);

      return {
        wireDark: createPart(wireDark),
        wireCyan: createPart(wireCyan),
        wireRed: createPart(wireRed),
        xt30Yellow: createPart(xt30Yellow)
      };
    }

    const motorBasePart = buildMotorBase();
    const motorCopperPart = buildMotorCopper();
    const motorShaftPart = buildMotorShaft();
    const propCWPart = buildPropeller(1);
    const propCCWPart = buildPropeller(-1);
    const propBlurPart = buildPropBlurDisc();

    // Exact 4 duct motor mount coordinates extracted from Simplex Quad.stl
    const MOTOR_MOUNTS = [
      { x:  44.63, y: 6.0, z: -40.59, dir:  1, isFront: true  }, // Front-Left (CW)
      { x:  44.63, y: 6.0, z:  40.59, dir: -1, isFront: true  }, // Front-Right (CCW)
      { x: -36.54, y: 6.0, z: -40.41, dir: -1, isFront: false }, // Rear-Left (CCW)
      { x: -36.54, y: 6.0, z:  40.41, dir:  1, isFront: false }  // Rear-Right (CW)
    ];

    const fcStack = buildFlightControllerStack();
    const wiringHarness = buildWiringHarness(MOTOR_MOUNTS);

    // -----------------------------------------------------------------------
    // CAD Reference Grid Floor
    // -----------------------------------------------------------------------
    const gridVerts = [];
    const halfGrid = 140;
    const step = 14;
    for (let i = -halfGrid; i <= halfGrid; i += step) {
      gridVerts.push(i, -1.5, -halfGrid, i, -1.5, halfGrid);
      gridVerts.push(-halfGrid, -1.5, i, halfGrid, -1.5, i);
    }
    const gridVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gridVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gridVerts), gl.STATIC_DRAW);
    const gridVertCount = gridVerts.length / 3;

    // -----------------------------------------------------------------------
    // Decode Simplex Quad STL Mesh
    // -----------------------------------------------------------------------
    let meshVbo = null;
    let meshIbo = null;
    let wireIbo = null;
    let triIndexCount = 0;
    let wireIndexCount = 0;
    let targetY = 14;

    async function inflateBase64Deflate(b64) {
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const ds = new DecompressionStream('deflate');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      return await new Response(ds.readable).arrayBuffer();
    }

    function uploadFrameMesh(positions, indices) {
      meshVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

      meshIbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      triIndexCount = indices.length;

      const wireArr = new Uint16Array(indices.length * 2);
      let w = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        wireArr[w++] = a; wireArr[w++] = b;
        wireArr[w++] = b; wireArr[w++] = c;
        wireArr[w++] = c; wireArr[w++] = a;
      }
      wireIbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, wireArr, gl.STATIC_DRAW);
      wireIndexCount = wireArr.length;

      if (overlay) overlay.classList.add('hidden');
    }

    async function loadGeometry() {
      try {
        const bundled = window.AFREH_STL_MODELS && window.AFREH_STL_MODELS.simplexQuad;
        if (bundled && typeof DecompressionStream !== 'undefined') {
          const buf = await inflateBase64Deflate(bundled);
          const dv = new DataView(buf);
          const vCount = dv.getUint32(0, true);
          const tCount = dv.getUint32(4, true);

          const positions = new Float32Array(vCount * 3);
          let offset = 8;
          for (let i = 0; i < vCount * 3; i++) {
            positions[i] = dv.getInt16(offset, true) * 0.01;
            offset += 2;
          }
          const indices = new Uint16Array(buf, offset, tCount * 3);
          uploadFrameMesh(positions, indices);
          return;
        }

        const modelUrl = stage.getAttribute('data-model-url') || 'assets/models/simplex-quad.stl';
        const res = await fetch(modelUrl);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const buf = await res.arrayBuffer();
        const dv = new DataView(buf);
        const tCount = dv.getUint32(80, true);
        const positions = new Float32Array(tCount * 9);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, minZ = Infinity, maxZ = -Infinity;
        let off = 84;
        for (let t = 0; t < tCount; t++) {
          off += 12;
          for (let v = 0; v < 3; v++) {
            const x = dv.getFloat32(off, true);
            const y = dv.getFloat32(off + 8, true);
            const z = -dv.getFloat32(off + 4, true);
            off += 12;
            const p = (t * 3 + v) * 3;
            positions[p] = x; positions[p + 1] = y; positions[p + 2] = z;
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
          }
          off += 2;
        }
        const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
        for (let i = 0; i < positions.length; i += 3) {
          positions[i] -= cx;
          positions[i + 1] -= minY;
          positions[i + 2] -= cz;
        }
        meshVbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        triIndexCount = tCount * 3;
        meshIbo = null;
        if (overlay) overlay.classList.add('hidden');
      } catch (err) {
        if (overlayText) {
          overlayText.innerHTML = 'Unable to load 3D preview. Please use the <strong>Download STL File</strong> button.';
        }
      }
    }

    // -----------------------------------------------------------------------
    // Camera, Flight Simulation State & Controls
    // -----------------------------------------------------------------------
    const defaultYaw = 0.72;
    const defaultPitch = 0.52;
    const defaultRadius = 250;

    let yaw = defaultYaw, targetYaw = defaultYaw;
    let pitch = defaultPitch, targetPitch = defaultPitch;
    let radius = defaultRadius, targetRadius = defaultRadius;
    let motorsOn = true;
    let throttle = 0.0;
    let propAngle = 0.0;
    let hoverPhase = 0.0;
    let autoRotate = true;
    let wireframeMode = false;
    let isDragging = false;
    let lastX = 0, lastY = 0;
    let pinchStartDist = 0;

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw -= dx * 0.0085;
      targetPitch = Math.max(-0.2, Math.min(1.48, targetPitch + dy * 0.0085));
    });

    const endDrag = () => { isDragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      targetRadius = Math.max(95, Math.min(480, targetRadius + e.deltaY * 0.22));
    }, { passive: false });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        isDragging = false;
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        targetRadius = Math.max(95, Math.min(480, targetRadius - (dist - pinchStartDist) * 0.6));
        pinchStartDist = dist;
      }
    }, { passive: true });

    if (btnMotors) {
      btnMotors.addEventListener('click', () => {
        motorsOn = !motorsOn;
        btnMotors.classList.toggle('active', motorsOn);
        btnMotors.setAttribute('aria-pressed', String(motorsOn));
      });
    }

    if (btnRotate) {
      btnRotate.addEventListener('click', () => {
        autoRotate = !autoRotate;
        btnRotate.classList.toggle('active', autoRotate);
        btnRotate.setAttribute('aria-pressed', String(autoRotate));
      });
    }

    if (btnWireframe) {
      btnWireframe.addEventListener('click', () => {
        wireframeMode = !wireframeMode;
        btnWireframe.classList.toggle('active', wireframeMode);
        btnWireframe.setAttribute('aria-pressed', String(wireframeMode));
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        targetYaw = defaultYaw;
        targetPitch = defaultPitch;
        targetRadius = defaultRadius;
      });
    }

    // -----------------------------------------------------------------------
    // Resize & Render Loop
    // -----------------------------------------------------------------------
    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(stage.clientWidth * dpr));
      const h = Math.max(1, Math.floor(stage.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeCanvas).observe(stage);
    } else {
      window.addEventListener('resize', resizeCanvas);
    }
    resizeCanvas();

    const meshPosLoc = gl.getAttribLocation(meshProg, 'aPos');
    const meshMvpLoc = gl.getUniformLocation(meshProg, 'uMVP');
    const meshModelLoc = gl.getUniformLocation(meshProg, 'uModel');
    const meshCamLoc = gl.getUniformLocation(meshProg, 'uCameraPos');
    const meshColorLoc = gl.getUniformLocation(meshProg, 'uColor');
    const meshAlphaLoc = gl.getUniformLocation(meshProg, 'uAlpha');
    const meshMetalLoc = gl.getUniformLocation(meshProg, 'uMetal');
    const meshWireLoc = gl.getUniformLocation(meshProg, 'uWireframe');

    const gridPosLoc = gl.getAttribLocation(gridProg, 'aPos');
    const gridMvpLoc = gl.getUniformLocation(gridProg, 'uMVP');

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    function drawPart(part, vp, modelMat, color, alpha, metal) {
      gl.uniformMatrix4fv(meshModelLoc, false, modelMat);
      gl.uniformMatrix4fv(meshMvpLoc, false, mat4Multiply(vp, modelMat));
      gl.uniform3fv(meshColorLoc, color);
      gl.uniform1f(meshAlphaLoc, alpha);
      gl.uniform1f(meshMetalLoc, metal);
      gl.uniform1i(meshWireLoc, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, part.vbo);
      gl.enableVertexAttribArray(meshPosLoc);
      gl.vertexAttribPointer(meshPosLoc, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, part.count);
    }

    const COLOR_FRAME  = new Float32Array([0.18, 0.56, 0.86]); // Afreh Royal-Cyan CAD finish
    const COLOR_MOTOR  = new Float32Array([0.18, 0.22, 0.30]); // Dark gunmetal aluminum
    const COLOR_COPPER = new Float32Array([0.82, 0.48, 0.20]); // Brushless copper windings
    const COLOR_SHAFT  = new Float32Array([0.78, 0.84, 0.90]); // Machined steel shaft/nut
    const COLOR_PROP_F = new Float32Array([0.08, 0.82, 0.96]); // Front props: vibrant cyan
    const COLOR_PROP_R = new Float32Array([0.92, 0.42, 0.16]); // Rear props: safety amber-orange
    const COLOR_BLUR_F = new Float32Array([0.22, 0.86, 1.00]);
    const COLOR_BLUR_R = new Float32Array([1.00, 0.56, 0.28]);

    // Flight Controller & Wiring Harness Material Colors
    const COLOR_ESC_PCB  = new Float32Array([0.10, 0.13, 0.18]); // Matte black 4-in-1 ESC PCB
    const COLOR_FC_PCB   = new Float32Array([0.06, 0.32, 0.28]); // Emerald-teal FC PCB
    const COLOR_IC_CHIP  = new Float32Array([0.09, 0.10, 0.13]); // Silicon QFN IC package
    const COLOR_GOLD     = new Float32Array([0.88, 0.70, 0.24]); // Brass standoffs & gold pads
    const COLOR_WIRE_BLK = new Float32Array([0.11, 0.13, 0.16]); // Matte black silicone wire
    const COLOR_WIRE_CYN = new Float32Array([0.12, 0.68, 0.92]); // Phase-accent cyan silicone wire
    const COLOR_WIRE_RED = new Float32Array([0.86, 0.16, 0.16]); // 14AWG Red VBAT+ power cable
    const COLOR_XT30_YLW = new Float32Array([0.95, 0.76, 0.08]); // Yellow XT30 battery connector
    const COLOR_LED_GRN  = new Float32Array([0.10, 0.96, 0.42]); // Power status LED
    const COLOR_LED_BLU  = new Float32Array([0.18, 0.65, 1.00]); // Telemetry/Armed LED

    let lastTime = performance.now();

    function render(now) {
      requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      resizeCanvas();

      // Smooth throttle spool-up / spool-down
      const targetThrottle = motorsOn ? 1.0 : 0.0;
      throttle += (targetThrottle - throttle) * Math.min(1, dt * 3.5);
      propAngle += dt * (28.0 * throttle); // High-RPM visual spin
      hoverPhase += dt * (1.8 + 1.4 * throttle);

      if (autoRotate && !isDragging) {
        targetYaw += dt * 0.32;
      }

      yaw += (targetYaw - yaw) * 0.12;
      pitch += (targetPitch - pitch) * 0.12;
      radius += (targetRadius - radius) * 0.12;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const eye = [
        Math.cos(pitch) * Math.sin(yaw) * radius,
        targetY + Math.sin(pitch) * radius,
        Math.cos(pitch) * Math.cos(yaw) * radius
      ];

      const proj = mat4Perspective(40 * Math.PI / 180, canvas.width / canvas.height, 1, 2000);
      const view = mat4LookAt(eye, [0, targetY, 0], [0, 1, 0]);
      const vp = mat4Multiply(proj, view);

      // 1. Draw CAD Reference Grid
      gl.useProgram(gridProg);
      gl.uniformMatrix4fv(gridMvpLoc, false, vp);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridVbo);
      gl.enableVertexAttribArray(gridPosLoc);
      gl.vertexAttribPointer(gridPosLoc, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, gridVertCount);

      // 2. Drone Hover Transform (lifts smoothly above grid when motors spool up)
      const hoverY = throttle * (12.0 + Math.sin(hoverPhase) * 2.4);
      const hoverRoll = throttle * Math.sin(hoverPhase * 0.85) * 0.032;
      const hoverPitch = throttle * Math.cos(hoverPhase * 0.7) * 0.025;
      const droneMat = mat4Multiply(
        mat4Translate(0, hoverY, 0),
        mat4Multiply(mat4RotateZ(hoverRoll), mat4RotateX(hoverPitch))
      );

      gl.useProgram(meshProg);
      gl.uniform3fv(meshCamLoc, new Float32Array(eye));

      // 3. Draw Simplex Quad STL Frame
      if (meshVbo && triIndexCount > 0) {
        gl.uniformMatrix4fv(meshModelLoc, false, droneMat);
        gl.uniformMatrix4fv(meshMvpLoc, false, mat4Multiply(vp, droneMat));
        gl.uniform3fv(meshColorLoc, COLOR_FRAME);
        gl.uniform1f(meshAlphaLoc, 1.0);
        gl.uniform1f(meshMetalLoc, 0.35);

        gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
        gl.enableVertexAttribArray(meshPosLoc);
        gl.vertexAttribPointer(meshPosLoc, 3, gl.FLOAT, false, 0, 0);

        if (wireframeMode && wireIbo) {
          gl.uniform1i(meshWireLoc, 1);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireIbo);
          gl.drawElements(gl.LINES, wireIndexCount, gl.UNSIGNED_SHORT, 0);
        } else {
          gl.uniform1i(meshWireLoc, 0);
          if (meshIbo) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIbo);
            gl.drawElements(gl.TRIANGLES, triIndexCount, gl.UNSIGNED_SHORT, 0);
          } else {
            gl.drawArrays(gl.TRIANGLES, 0, triIndexCount);
          }
        }
      }

      // 4. Draw Flight Controller Stack, 3-Phase Motor Cables & Power Harness
      if (meshVbo && !wireframeMode) {
        // 4-in-1 ESC + Flight Controller Stack
        drawPart(fcStack.escBoard, vp, droneMat, COLOR_ESC_PCB, 1.0, 0.2);
        drawPart(fcStack.fcBoard, vp, droneMat, COLOR_FC_PCB, 1.0, 0.22);
        drawPart(fcStack.icChips, vp, droneMat, COLOR_IC_CHIP, 1.0, 0.4);
        drawPart(fcStack.goldPads, vp, droneMat, COLOR_GOLD, 1.0, 0.88);
        drawPart(fcStack.silverParts, vp, droneMat, COLOR_SHAFT, 1.0, 0.9);

        // Status LEDs (green steady power LED, blue telemetry blink faster when armed)
        drawPart(fcStack.ledGreen, vp, droneMat, COLOR_LED_GRN, 1.0, 0.1);
        const blinkFreq = motorsOn ? 10.0 : 2.5;
        const ledPulse = Math.sin(now * 0.001 * blinkFreq) > 0 ? 1.0 : 0.25;
        drawPart(fcStack.ledBlue, vp, droneMat, new Float32Array([
          COLOR_LED_BLU[0] * ledPulse,
          COLOR_LED_BLU[1] * ledPulse,
          COLOR_LED_BLU[2] * ledPulse
        ]), 1.0, 0.1);

        // 3-Phase Silicone Motor Cables + Red/Black XT30 Battery Pigtail
        drawPart(wiringHarness.wireDark, vp, droneMat, COLOR_WIRE_BLK, 1.0, 0.15);
        drawPart(wiringHarness.wireCyan, vp, droneMat, COLOR_WIRE_CYN, 1.0, 0.18);
        drawPart(wiringHarness.wireRed, vp, droneMat, COLOR_WIRE_RED, 1.0, 0.18);
        drawPart(wiringHarness.xt30Yellow, vp, droneMat, COLOR_XT30_YLW, 1.0, 0.22);

        // 5. Draw 4x Brushless Motors & Spinning Propellers
        for (let i = 0; i < MOTOR_MOUNTS.length; i++) {
          const m = MOTOR_MOUNTS[i];
          const mountMat = mat4Multiply(droneMat, mat4Translate(m.x, m.y, m.z));

          // Motor housing, copper stator, steel shaft/nut
          drawPart(motorBasePart, vp, mountMat, COLOR_MOTOR, 1.0, 0.75);
          drawPart(motorCopperPart, vp, mountMat, COLOR_COPPER, 1.0, 0.85);
          drawPart(motorShaftPart, vp, mountMat, COLOR_SHAFT, 1.0, 0.9);

          // Spinning 3-blade propeller seated on rotor bell (y + 9.2mm)
          const spinMat = mat4Multiply(
            mountMat,
            mat4Multiply(mat4Translate(0, 9.2, 0), mat4RotateY(propAngle * m.dir + i * 1.1))
          );
          const propPart = m.dir > 0 ? propCWPart : propCCWPart;
          const propColor = m.isFront ? COLOR_PROP_F : COLOR_PROP_R;
          drawPart(propPart, vp, spinMat, propColor, 1.0, 0.25);
        }

        // Translucent Prop-Blur Discs (drawn last with depthWrite=false for clean alpha)
        if (throttle > 0.12) {
          gl.depthMask(false);
          const blurAlpha = throttle * 0.22;
          for (let i = 0; i < MOTOR_MOUNTS.length; i++) {
            const m = MOTOR_MOUNTS[i];
            const discMat = mat4Multiply(droneMat, mat4Translate(m.x, m.y + 9.4, m.z));
            const blurColor = m.isFront ? COLOR_BLUR_F : COLOR_BLUR_R;
            drawPart(propBlurPart, vp, discMat, blurColor, blurAlpha, 0.1);
          }
          gl.depthMask(true);
        }
      }
    }

    loadGeometry();
    requestAnimationFrame(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStlViewer);
  } else {
    initStlViewer();
  }
})();
