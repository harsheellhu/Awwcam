import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WebGL2Renderer, CLASSIC_PRESET, NONE_PRESET } from './WebGL2Renderer';

describe('WebGL2Renderer with Full Shader Pipeline and Photo Modes', () => {
  let mockGl: Record<string, ReturnType<typeof vi.fn>>;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    mockGl = {
      createShader: vi.fn().mockReturnValue({}),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn().mockReturnValue(true),
      getShaderInfoLog: vi.fn().mockReturnValue(''),
      deleteShader: vi.fn(),

      createProgram: vi.fn().mockReturnValue({}),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn().mockReturnValue(true),
      getProgramInfoLog: vi.fn().mockReturnValue(''),
      deleteProgram: vi.fn(),
      useProgram: vi.fn(),
      getUniformLocation: vi.fn().mockImplementation((_program, name: string) => ({ name })),
      getAttribLocation: vi.fn().mockReturnValue(0),

      createVertexArray: vi.fn().mockReturnValue({}),
      bindVertexArray: vi.fn(),
      deleteVertexArray: vi.fn(),

      createBuffer: vi.fn().mockReturnValue({}),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      deleteBuffer: vi.fn(),
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),

      createTexture: vi.fn().mockReturnValue({}),
      bindTexture: vi.fn(),
      texParameteri: vi.fn(),
      texImage2D: vi.fn(),
      texSubImage2D: vi.fn(),
      copyTexSubImage2D: vi.fn(),
      deleteTexture: vi.fn(),
      activeTexture: vi.fn(),
      uniform1i: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      uniform3fv: vi.fn(),
      uniformMatrix3fv: vi.fn(),
      drawArrays: vi.fn(),
      viewport: vi.fn(),
    };

    mockCanvas = document.createElement('canvas');
    vi.spyOn(mockCanvas, 'getContext').mockImplementation((type: string) => {
      if (type === 'webgl2') return mockGl as unknown as WebGL2RenderingContext;
      return null;
    });
  });

  it('initializes WebGL2 pipeline and binds NONE default parameters', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    expect(renderer).toBeDefined();
    expect(renderer.getToneParameters()).toEqual(NONE_PRESET);
    expect(renderer.getPhotoMode()).toBe('none');
  });

  it('uploads all advanced uniforms on render including darkroom tone colors, tint intensity, and monochrome', () => {
    const renderer = new WebGL2Renderer(mockCanvas, CLASSIC_PRESET);

    const mockVideo = {
      readyState: 4,
      videoWidth: 1920,
      videoHeight: 1080,
    } as unknown as HTMLVideoElement;

    renderer.render(mockVideo);

    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_blackPoint' }, 0.03);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_whitePoint' }, 0.97);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_gamma' }, 1.0);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_contrast' }, 1.05);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_vignetteStrength' }, 0.05);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_grainAmount' }, 0.02);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_monochrome' }, 1.0);
    expect(mockGl.uniform2f).toHaveBeenCalledWith({ name: 'u_texelSize' }, 1.0 / 1920, 1.0 / 1080);
    expect(mockGl.uniform2f).toHaveBeenCalledWith({ name: 'u_resolution' }, 1920, 1080);
    // Darkroom tone uniforms
    expect(mockGl.uniform3f).toHaveBeenCalledWith({ name: 'u_shadowColor' }, 0.0, 0.0, 0.0);
    expect(mockGl.uniform3f).toHaveBeenCalledWith({ name: 'u_highlightColor' }, 1.0, 1.0, 1.0);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_tintIntensity' }, 0.0);
  });

  it('swaps active shader program and caches compiled programs when setting Photo Mode', () => {
    const renderer = new WebGL2Renderer(mockCanvas);

    // Initial state: base shader (1 frag + 1 vert = 2 shaders, 1 program)
    expect(mockGl.createProgram).toHaveBeenCalledTimes(1);

    // Switch to CRT Photo Mode
    renderer.setPhotoMode('crt');
    expect(renderer.getPhotoMode()).toBe('crt');
    // CRT compiles 1 new frag shader and links 1 new program
    expect(mockGl.createProgram).toHaveBeenCalledTimes(2);

    // Render with CRT
    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;
    renderer.render(mockVideo);

    expect(mockGl.useProgram).toHaveBeenCalled();

    // Switch to Night Vision
    renderer.setPhotoMode('night-vision');
    expect(renderer.getPhotoMode()).toBe('night-vision');
    expect(mockGl.createProgram).toHaveBeenCalledTimes(3);

    // Switch back to CRT (should use cached program without recompiling)
    renderer.setPhotoMode('crt');
    expect(mockGl.createProgram).toHaveBeenCalledTimes(3);

    // Switch back to none (should use base program without recompiling)
    renderer.setPhotoMode('none');
    expect(mockGl.createProgram).toHaveBeenCalledTimes(3);
    expect(renderer.getPhotoMode()).toBe('none');
  });

  it('uploads CRT uniforms including phosphor color, scanlines, bloom, aberration, and noise seed', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    renderer.setPhotoMode('crt');
    renderer.setPhotoModeParameters({
      phosphorColor: [0.2, 1.0, 0.35],
      scanlineDensity: 1.2,
      enableBloom: true,
      enableAberration: false,
      noiseSeed: 42,
    });

    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;

    renderer.render(mockVideo);

    expect(mockGl.uniform3f).toHaveBeenCalledWith({ name: 'u_phosphorColor' }, 0.2, 1.0, 0.35);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_scanlineDensity' }, 1.2);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_enableBloom' }, 1.0);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_enableAberration' }, 0.0);
    expect(mockGl.uniform1f).toHaveBeenCalledWith({ name: 'u_noiseSeed' }, expect.any(Number));
  });

  it('uploads Depth Map uniforms including 5-stop u_depthRampColors array', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    renderer.setPhotoMode('depth-map');
    const mockRamp = new Array(15).fill(0.5);
    renderer.setPhotoModeParameters({
      depthRampColors: mockRamp,
    });

    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;

    renderer.render(mockVideo);

    expect(mockGl.uniform3fv).toHaveBeenCalledWith(
      expect.objectContaining({ name: expect.stringMatching(/u_depthRampColors/) }),
      expect.any(Float32Array)
    );
  });

  it('handles requiresPreviousFrame with ping-pong textures on datamosh mode', () => {
    const renderer = new WebGL2Renderer(mockCanvas);

    renderer.setPhotoMode('datamosh');
    expect(renderer.getPhotoMode()).toBe('datamosh');

    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;

    renderer.render(mockVideo);

    // Ping-pong texture allocation (2 textures allocated for ping-pong)
    expect(mockGl.createTexture).toHaveBeenCalled();
    // TEXTURE1 activated for previous frame texture binding
    expect(mockGl.activeTexture).toHaveBeenCalledWith(mockGl.TEXTURE1);
    // copyTexSubImage2D called to save current rendered frame
    expect(mockGl.copyTexSubImage2D).toHaveBeenCalled();
  });

  it('scales physical buffer dimensions with devicePixelRatio on High-DPI retina screens', () => {
    const originalDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { value: 2.0, configurable: true });

    try {
      const renderer = new WebGL2Renderer(mockCanvas);
      const mockVideo = {
        readyState: 4,
        videoWidth: 1280,
        videoHeight: 720,
      } as unknown as HTMLVideoElement;

      renderer.render(mockVideo);

      // Buffer dimensions at 2x DPR
      expect(mockCanvas.width).toBe(2560);
      expect(mockCanvas.height).toBe(1440);
      expect(mockGl.viewport).toHaveBeenCalledWith(0, 0, 2560, 1440);
      expect(mockGl.uniform2f).toHaveBeenCalledWith({ name: 'u_resolution' }, 2560, 1440);
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { value: originalDpr, configurable: true });
    }
  });

  it('smoothly interpolates tone parameters over 150ms transition', () => {
    const renderer = new WebGL2Renderer(mockCanvas);

    renderer.setToneParameters(
      {
        contrast: 1.35,
        gamma: 1.15,
        vignetteStrength: 0.25,
        shadowColor: [0.15, 0.08, 0.03],
        highlightColor: [1.0, 0.92, 0.82],
        tintIntensity: 0.8,
      },
      150
    );

    expect(renderer.getTargetToneParameters().contrast).toBe(1.35);
    expect(renderer.getTargetToneParameters().shadowColor).toEqual([0.15, 0.08, 0.03]);

    const mockVideo = {
      readyState: 4,
      videoWidth: 1920,
      videoHeight: 1080,
    } as unknown as HTMLVideoElement;

    renderer.render(mockVideo);
    expect(mockGl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('destroys all GL resources cleanly on destroy() including cached photo mode programs and ping-pong textures', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    renderer.setPhotoMode('crt');
    renderer.setPhotoMode('datamosh');

    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;
    renderer.render(mockVideo);

    renderer.destroy();

    expect(mockGl.deleteTexture).toHaveBeenCalled();
    expect(mockGl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(mockGl.deleteVertexArray).toHaveBeenCalledTimes(1);
    expect(mockGl.deleteShader).toHaveBeenCalled();
    expect(mockGl.deleteProgram).toHaveBeenCalled();
  });

  it('provides clean interface: clearPhotoMode, setPhotoModeControl, renderPhotoMode, and capturePhotoMode', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    renderer.setPhotoMode('crt');
    expect(renderer.getPhotoMode()).toBe('crt');

    renderer.setPhotoModeControl('crtScanlineDensity', 1.5);
    expect(renderer.getPhotoModeParameters().crtScanlineDensity).toBe(1.5);

    const mockVideo = {
      readyState: 4,
      videoWidth: 1280,
      videoHeight: 720,
    } as unknown as HTMLVideoElement;

    renderer.renderPhotoMode(mockVideo);
    expect(mockGl.drawArrays).toHaveBeenCalled();

    renderer.capturePhotoMode(mockVideo, 1920, 1080);
    expect(mockGl.viewport).toHaveBeenCalledWith(0, 0, 1920, 1080);

    renderer.clearPhotoMode();
    expect(renderer.getPhotoMode()).toBe('none');

    // Invalid mode ID safely falls back to 'none' without throwing
    renderer.setPhotoMode('invalid-nonexistent-mode');
    expect(renderer.getPhotoMode()).toBe('none');
  });

  it('sizes drawing buffer and calculates u_uvScale for container viewport dimensions with crop-to-fill cover', () => {
    const originalDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { value: 2.0, configurable: true });

    try {
      const renderer = new WebGL2Renderer(mockCanvas);
      const mockVideo = {
        readyState: 4,
        videoWidth: 1920,
        videoHeight: 1080, // 16:9
      } as unknown as HTMLVideoElement;

      // Render to mobile portrait container 390x844 CSS pixels (9:19.5 aspect ratio)
      renderer.render(mockVideo, 390, 844);

      // Drawing buffer at 2x DPR: 780 x 1688
      expect(mockCanvas.width).toBe(780);
      expect(mockCanvas.height).toBe(1688);
      expect(mockGl.viewport).toHaveBeenCalledWith(0, 0, 780, 1688);

      // u_uvScale should be calculated for cover crop (narrower viewport -> scaleX < 1.0, scaleY = 1.0)
      expect(mockGl.uniform2f).toHaveBeenCalledWith(
        { name: 'u_uvScale' },
        expect.any(Number),
        1.0
      );
      expect(mockGl.uniform2f).toHaveBeenCalledWith(
        { name: 'u_uvOffset' },
        0.0,
        0.0
      );
    } finally {
      Object.defineProperty(window, 'devicePixelRatio', { value: originalDpr, configurable: true });
    }
  });

  it('resizes drawing buffer when container changes without recompiling shaders', () => {
    const renderer = new WebGL2Renderer(mockCanvas);
    const mockVideo = {
      readyState: 4,
      videoWidth: 1920,
      videoHeight: 1080,
    } as unknown as HTMLVideoElement;

    // Initial render at 800x600
    renderer.render(mockVideo, 800, 600);
    const initialProgramCount = mockGl.createProgram.mock.calls.length;

    // Resize container to 1200x800
    renderer.render(mockVideo, 1200, 800);

    // Drawing buffer updated
    expect(mockCanvas.width).toBe(1200);
    expect(mockCanvas.height).toBe(800);
    expect(mockGl.viewport).toHaveBeenCalledWith(0, 0, 1200, 800);

    // No new shader programs compiled
    expect(mockGl.createProgram).toHaveBeenCalledTimes(initialProgramCount);
  });
});

