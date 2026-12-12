import { type FC } from 'react';
import { DeviceSwitcher } from './DeviceSwitcher';
import { useUIStore } from '../../stores/uiStore';
import { useCaptureStore } from '../../stores/captureStore';
import { useCameraStream } from '../../hooks/useCameraStream';
import { useFilterStore } from '../../stores/filterStore';
import { CAMERA_REGISTRY } from '../common/cameraRegistry';
export interface CameraTopBarProps {
  className?: string;
}

export const CameraTopBar: FC<CameraTopBarProps> = ({ className = '' }) => {
  const { setCurrentScreen, togglePanel, activePanel, hudVisible } = useUIStore();
  const { timerMode } = useCaptureStore();
  const { devices, activeDeviceId, facingMode, switchDevice, toggleFacing } = useCameraStream({ enabled: false }); // Already managed by App.tsx, just reading state
  
  const isTimerOpen = activePanel === 'timer';
  const isGalleryOpen = activePanel === 'gallery';
  const { activeFilterId, activePhotoModeId } = useFilterStore();

  const activeCameraId = activePhotoModeId && activePhotoModeId !== 'none'
    ? CAMERA_REGISTRY.find(c => c.engineId === activePhotoModeId)?.id
    : CAMERA_REGISTRY.find(c => c.engineId === activeFilterId)?.id || CAMERA_REGISTRY[0].id;

  const activeCamera = CAMERA_REGISTRY.find(c => c.id === activeCameraId);

  return (
    <div
      className={`absolute top-0 left-0 right-0 pt-[max(0.75rem,env(safe-area-inset-top))] px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] flex items-center justify-between pointer-events-none z-20 ${className}`}
      style={{
        opacity: hudVisible ? 1 : 0.1,
        transition: 'opacity 300ms linear',
      }}
    >
      {/* Left Cluster: Back to Cabinet & Brand */}
      <div className="flex items-center space-x-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setCurrentScreen('landing')}
          data-testid="back-to-world-btn"
          aria-label="Return to Camera Collection"
          className="px-2.5 py-1 sm:px-3 sm:py-1.5 min-h-[38px] flex items-center space-x-1.5 justify-center font-mono text-xs tracking-hud uppercase border bg-black/80 border-gray-800 text-gray-300 hover:text-white hover:border-gray-600 hover:bg-gray-900 transition-all cursor-pointer outline-none shadow-sm"
        >
          <span>←</span>
          <span>CAMERAS</span>
        </button>

        <div className="hidden sm:flex flex-col ml-2">
          <span className="font-mono text-[10px] tracking-widest text-gray-400 uppercase leading-none">
            AWWCAM_RENDER_TEST
          </span>
          <span className="font-mono text-[9px] tracking-widest text-[#E8492A] uppercase leading-none mt-1 font-bold">
            LOOK / {activeCamera?.shortLabel || 'CLASSIC'}
          </span>
        </div>
      </div>

      {/* Right Cluster: Timer, Device Switcher, Gallery */}
      <div className="flex items-center space-x-1.5 pointer-events-auto">
        {/* Timer Button */}
        <button
          type="button"
          onClick={() => togglePanel('timer')}
          data-testid="top-timer-btn"
          aria-label="Capture Timer"
          className={`px-2.5 py-1 min-h-[38px] flex items-center font-mono text-xs tracking-hud uppercase border transition-all cursor-pointer ${
            isTimerOpen || timerMode > 0
              ? 'bg-[#F5F5F0] text-black border-[#F5F5F0] font-bold'
              : 'bg-black/80 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-600'
          }`}
        >
          {timerMode > 0 ? `${timerMode}S` : 'TIMER'}
        </button>

        {/* Device Switcher / Lens */}
        <DeviceSwitcher
          devices={devices}
          activeDeviceId={activeDeviceId}
          facingMode={facingMode}
          onSwitchDevice={switchDevice}
          onToggleFacing={toggleFacing}
        />

        {/* Gallery Button */}
        <button
          type="button"
          onClick={() => togglePanel('gallery')}
          data-testid="toggle-gallery-btn"
          aria-label="Open photo gallery"
          className={`px-3 py-1 min-h-[38px] flex items-center font-mono text-xs tracking-hud uppercase border transition-all cursor-pointer ${
            isGalleryOpen
              ? 'bg-[#F5F5F0] text-black border-[#F5F5F0] font-bold'
              : 'bg-black/80 border-gray-800 text-gray-200 hover:bg-gray-900 hover:text-white hover:border-gray-600'
          }`}
        >
          GALLERY
        </button>
      </div>
    </div>
  );
};
