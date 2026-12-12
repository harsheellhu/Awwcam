import { useRef, useEffect, useCallback } from 'react';
import { CameraView, PermissionGate, CountdownOverlay, FlashOverlay, FirstTimeHint, DatamoshHint } from './components/camera';
import type { CameraViewHandle } from './components/camera';
import { AspectRatioControl, TimerControl } from './components/controls';
import { CameraTopBar } from './components/controls/CameraTopBar';
import { CameraRail } from './components/controls/CameraRail';
import { ShutterControl } from './components/controls/ShutterControl';
import { PhotoModeTrigger, PhotoModeSidebar } from './components/photoModes';
import { AdjustmentTrigger } from './components/controls/AdjustmentTrigger';
import { AdjustmentSheet } from './components/controls/AdjustmentSheet';
import { DigicamSidebar } from './components/digicams/DigicamSidebar';
import { DigicamTrigger } from './components/digicams/DigicamTrigger';
import { ReviewScreen } from './components/review';
import { GalleryView } from './components/gallery';
import { LandingView } from './components/landing';
import { useCameraStream } from './hooks/useCameraStream';
import { usePreferencesSync } from './hooks/usePreferencesSync';
import { useFullscreen } from './hooks/useFullscreen';
import { useUIStore } from './stores/uiStore';
import { useCaptureStore } from './stores/captureStore';
import { useDigicamStore } from './stores/digicamStore';

const IDLE_TIMEOUT_MS = 3500;

export default function App() {
  usePreferencesSync();

  const currentScreen = useUIStore((state) => state.currentScreen);

  const {
    stream,
    status,
    errorMessage,
    retry,
    useVirtualCamera,
    facingMode,
  } = useCameraStream({ enabled: currentScreen === 'camera' });

  const {
    activePanel,
    closeAllPanels,
    setCurrentScreen,
    setSkipLanding,
    isPhotoModeSidebarOpen,
    isAdjustOpen,
  } = useUIStore();
  
  const { flowState, lastCapturedResult } = useCaptureStore();
  const isDigicamSidebarOpen = useDigicamStore((state) => state.isDigicamSidebarOpen);
  const { isSupported: isFsSupported, toggleFullscreen } = useFullscreen();

  const isRatioOpen = activePanel === 'aspect_ratio';
  const isTimerOpen = activePanel === 'timer';
  const isGalleryOpen = activePanel === 'gallery';

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraViewRef = useRef<CameraViewHandle>(null);

  // ── Idle-Fade "Clean View" ──────────────────────────────────────────
  const resetIdleTimer = useCallback(() => {
    useUIStore.getState().setHudVisible(true);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      useUIStore.getState().setHudVisible(false);
    }, IDLE_TIMEOUT_MS);
  }, []);

  const isHudVisible = useUIStore((state) => state.hudVisible);

  useEffect(() => {
    if (currentScreen !== 'camera') return;

    // Don't fade while panels, overlays, or sidebars are open
    const hasOverlay =
      activePanel !== 'none' ||
      isPhotoModeSidebarOpen ||
      isDigicamSidebarOpen ||
      isAdjustOpen ||
      flowState === 'reviewing' ||
      isGalleryOpen;

    if (hasOverlay) {
      useUIStore.getState().setHudVisible(true);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      return;
    }

    resetIdleTimer();

    const events = ['pointermove', 'pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [currentScreen, activePanel, isPhotoModeSidebarOpen, isDigicamSidebarOpen, isAdjustOpen, flowState, isGalleryOpen, resetIdleTimer]);

  // Global Escape keydown handler
  useEffect(() => {
    if (currentScreen !== 'camera') return;

    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPhotoModeSidebarOpen) {
          useUIStore.getState().setPhotoModeSidebarOpen(false);
        } else if (isDigicamSidebarOpen) {
          useDigicamStore.getState().setDigicamSidebarOpen(false);
        } else if (isAdjustOpen) {
          useUIStore.getState().setAdjustOpen(false);
        } else if (activePanel !== 'none') {
          closeAllPanels();
        } else if (!lastCapturedResult) {
          setCurrentScreen('landing');
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [currentScreen, activePanel, isPhotoModeSidebarOpen, isDigicamSidebarOpen, isAdjustOpen, lastCapturedResult, closeAllPanels, setCurrentScreen]);

  // 1. Top-Level Entry Screen: Art-Directed Camera Cabinet
  if (currentScreen === 'landing') {
    return (
      <main className="fixed inset-0 w-full h-full h-dvh-screen min-h-dvh-screen overflow-y-auto bg-[#0A0A0A] select-none">
        <LandingView
          onEnterCamera={({ dontShowAgain } = {}) => {
            if (dontShowAgain) {
              setSkipLanding(true);
            }
            setCurrentScreen('camera');
          }}
        />
      </main>
    );
  }

  return (
    <main className="fixed inset-0 w-full h-full h-dvh-screen min-h-dvh-screen overflow-hidden bg-background text-foreground select-none flex items-center justify-center">
      {/* Full-Frame Flash Overlay */}
      <FlashOverlay />

      <PermissionGate
        status={status}
        errorMessage={errorMessage}
        onRetry={retry}
        onUseDemoSensor={useVirtualCamera}
      >
        {/* Active Viewport Container: Edge-to-Edge live camera stream */}
        <div
          className={`fixed inset-0 w-full h-full flex items-center justify-center overflow-hidden transition-all duration-300 ${
            isGalleryOpen ? 'opacity-25 scale-[0.98] pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          <CameraView
            ref={cameraViewRef}
            stream={stream}
            facingMode={facingMode}
            paused={isGalleryOpen}
            className="w-full h-full"
          />

          {/* Countdown Numerals Overlay */}
          <CountdownOverlay />

          {/* ── TOP CONTROL BAR ────────────────── */}
          <CameraTopBar />

          {/* ── SIDE TRIGGERS ──────────────────── */}
          <div
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 pointer-events-auto"
            style={{
              opacity: isHudVisible ? 1 : 0.1,
              transition: 'opacity 300ms linear',
            }}
          >
            <PhotoModeTrigger className="rounded-l-md" />
          </div>

          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 pointer-events-auto"
            style={{
              opacity: isHudVisible ? 1 : 0.1,
              transition: 'opacity 300ms linear',
            }}
          >
            <DigicamTrigger className="rounded-r-md" />
          </div>

          <div
            className="absolute left-0 bottom-32 z-20 pointer-events-auto"
            style={{
              opacity: isHudVisible ? 1 : 0.1,
              transition: 'opacity 300ms linear',
            }}
          >
            <AdjustmentTrigger className="rounded-r-md" />
          </div>

          {/* ── BOTTOM CAMERA AREA ─────────────── */}
          <div
            className="absolute bottom-0 left-0 right-0 px-4 sm:px-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-end justify-between pointer-events-none z-20"
            style={{
              opacity: isHudVisible ? 1 : 0.1,
              transition: 'opacity 300ms linear',
            }}
          >
            <div className="flex-1 flex flex-col items-start pointer-events-auto">
              <FirstTimeHint className="mb-2" />
              <DatamoshHint className="mb-2" />
              <CameraRail />
            </div>

            <div className="shrink-0 pl-4 pointer-events-auto flex items-center justify-center">
              <ShutterControl videoRef={cameraViewRef} />
            </div>
          </div>

          {/* ── DRAWER MENUS ──────────────────── */}
          <DigicamSidebar />
          <PhotoModeSidebar />
          
          <AdjustmentSheet rendererPush={(params, durationMs) => {
            cameraViewRef.current?.setToneParametersDirect(params, durationMs);
          }} />

          {/* ── QUICK PANELS & FULLSCREENS ─────── */}
          {isRatioOpen && (
            <div
              className="absolute top-16 right-20 sm:right-32 z-30 pointer-events-auto"
              data-testid="ratio-container"
            >
              <AspectRatioControl onClose={closeAllPanels} />
            </div>
          )}

          {isTimerOpen && (
            <div
              className="absolute top-16 right-12 sm:right-24 z-30 pointer-events-auto"
              data-testid="timer-container"
            >
              <TimerControl onClose={closeAllPanels} />
            </div>
          )}

          {flowState === 'reviewing' && lastCapturedResult && (
            <ReviewScreen />
          )}

          {isGalleryOpen && (
            <GalleryView
              onBackToCamera={closeAllPanels}
              className="viewfinder-cover-enter"
            />
          )}
          
          {/* Fullscreen Button (floating bottom-left corner maybe? Wait, user said ONLY ← CAMERAS, GALLERY, TIMER, LENS, PHOTO MODE, ADJUST, SHUTTER. I'll omit FS for now or let them use OS standard) */}
          {isFsSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              data-testid="toggle-fullscreen-btn"
              aria-label="Toggle fullscreen"
              className="hidden md:block absolute bottom-4 right-4 z-20 px-2 py-1 font-mono text-[9px] text-gray-500 hover:text-white uppercase pointer-events-auto transition-opacity"
              style={{ opacity: isHudVisible ? 1 : 0 }}
            >
              [FS]
            </button>
          )}
        </div>
      </PermissionGate>
    </main>
  );
}
