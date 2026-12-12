import { type FC, useEffect } from 'react';
import { useDigicamStore } from '../../stores/digicamStore';
import { DIGICAM_REGISTRY } from '../../digicams/registry';
import { useUIStore } from '../../stores/uiStore';

export interface DigicamSidebarProps {
  className?: string;
}

export const DigicamSidebar: FC<DigicamSidebarProps> = ({ className = '' }) => {
  const { isDigicamSidebarOpen, setDigicamSidebarOpen, activeDigicamId, setActiveDigicamId } = useDigicamStore();
  const { hudVisible } = useUIStore();

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDigicamSidebarOpen) {
        setDigicamSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isDigicamSidebarOpen, setDigicamSidebarOpen]);

  if (!isDigicamSidebarOpen) return null;

  return (
    <div
      data-testid="digicam-sidebar"
      className={`absolute top-0 bottom-0 left-0 w-[320px] bg-black border-r border-gray-800 z-40 flex flex-col pointer-events-auto transform transition-transform duration-300 ease-in-out ${className}`}
      style={{ opacity: hudVisible ? 1 : 0.1, transform: 'translateX(0)' }}
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-900">
        <h2 className="font-mono text-xs tracking-widest text-gray-300 uppercase">AWWCAM / CAMERAS</h2>
        <button
          onClick={() => setDigicamSidebarOpen(false)}
          className="text-gray-500 hover:text-white font-mono text-sm leading-none"
        >
          ×
        </button>
      </div>
      
      <div className="p-4 border-b border-gray-900">
        <h3 className="font-mono text-[10px] tracking-hud text-[#E8492A] font-bold">DIGICAM</h3>
      </div>

      <div className="flex-1 overflow-y-auto hide-scrollbar p-4 flex flex-col gap-6">
        {DIGICAM_REGISTRY.map((camera) => {
          const isActive = activeDigicamId === camera.id;
          return (
            <button
              key={camera.id}
              onClick={() => setActiveDigicamId(camera.id)}
              className={`w-full text-left group transition-all duration-200 cursor-pointer ${
                isActive ? 'opacity-100' : 'opacity-50 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-8 h-8 flex items-center justify-center border ${isActive ? 'border-[#E8492A] text-[#E8492A]' : 'border-gray-700 text-gray-400'}`}>
                  {/* Abstract Camera Logo based on icon string or index */}
                  <span className="font-mono text-[8px] leading-none">{camera.icon}</span>
                </div>
                <div>
                  <div className={`font-mono text-xs font-bold tracking-wider ${isActive ? 'text-white' : 'text-gray-300'}`}>
                    {camera.name}
                  </div>
                </div>
              </div>
              <div className="w-full aspect-[4/3] bg-gray-900 border border-gray-800 overflow-hidden rounded-sm relative">
                {/* Fallback preview rendering if preview path isn't real */}
                <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-gray-600">
                  {camera.id} PREVIEW
                </div>
              </div>
            </button>
          );
        })}
      </div>
      
      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};
