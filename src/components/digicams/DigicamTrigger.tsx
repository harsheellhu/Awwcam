import { type FC } from 'react';
import { useDigicamStore } from '../../stores/digicamStore';

export interface DigicamTriggerProps {
  className?: string;
}

export const DigicamTrigger: FC<DigicamTriggerProps> = ({ className = '' }) => {
  const { toggleDigicamSidebar } = useDigicamStore();

  return (
    <button
      type="button"
      onClick={toggleDigicamSidebar}
      data-testid="digicam-trigger"
      aria-label="Select Digicam Mode"
      className={`flex items-center space-x-1.5 px-3 py-2 min-h-[44px] bg-black/80 border border-gray-800 text-gray-200 hud-label text-[10px] tracking-hud uppercase hover:bg-gray-900 hover:text-white hover:border-gray-600 active:bg-gray-800 transition-all cursor-pointer ${className}`}
    >
      <span className="font-mono text-[#E8492A] font-bold">DIGICAM</span>
    </button>
  );
};
