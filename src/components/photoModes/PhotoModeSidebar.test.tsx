import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { PhotoModeSidebar } from './PhotoModeSidebar';
import { PhotoModeTrigger } from './PhotoModeTrigger';
import { useUIStore } from '../../stores/uiStore';
import { useFilterStore } from '../../stores/filterStore';
import { PHOTO_MODE_REGISTRY } from '../../photoModes/registry';

describe('Dedicated Photo Mode System', () => {
  beforeEach(() => {
    useUIStore.getState().resetUI();
    useFilterStore.getState().resetFilter();
    useUIStore.setState({ isPhotoModeSidebarOpen: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. PhotoModeTrigger: renders button and toggles sidebar state', () => {
    render(<PhotoModeTrigger />);

    const trigger = screen.getByTestId('photo-mode-trigger');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('PHOTO MODE');

    // No active mode is announced when mode is none
    expect(trigger).toHaveAttribute('aria-label', 'Photo Mode utility');

    // Click trigger -> opens sidebar
    fireEvent.click(trigger);
    expect(useUIStore.getState().isPhotoModeSidebarOpen).toBe(true);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // When CRT is active, the trigger announces it
    act(() => {
      useFilterStore.getState().setActivePhotoModeId('crt');
    });
    expect(trigger).toHaveAttribute('aria-label', 'Photo Mode utility: CRT active');
  });

  it('2. PhotoModeSidebar: renders all photo modes dynamically from registry', () => {
    useUIStore.setState({ isPhotoModeSidebarOpen: true });
    render(<PhotoModeSidebar />);

    expect(screen.getByTestId('photo-mode-sidebar')).toBeInTheDocument();
    expect(screen.getByText('PHOTO MODE')).toBeInTheDocument();

    // Verifies all modes from registry are present
    PHOTO_MODE_REGISTRY.forEach((mode) => {
      expect(screen.getByTestId(`photo-mode-card-${mode.id}`)).toBeInTheDocument();
    });
  });

  it('3. Mode Selection & Contextual Controls: selecting a mode displays parameters without closing sidebar', () => {
    useUIStore.setState({ isPhotoModeSidebarOpen: true });
    render(<PhotoModeSidebar />);

    // Select CRT
    const crtCard = screen.getByTestId('photo-mode-card-crt');
    fireEvent.click(crtCard);

    expect(useFilterStore.getState().activePhotoModeId).toBe('crt');
    expect(useUIStore.getState().isPhotoModeSidebarOpen).toBe(true); // Sidebar stays open

    // Contextual CRT parameters appear
    expect(screen.getByTestId('photo-mode-controls')).toBeInTheDocument();
    expect(screen.getByTestId('crt-controls')).toBeInTheDocument();
    expect(screen.getByTestId('opt-crt-intensity')).toBeInTheDocument();
    expect(screen.getByTestId('opt-crt-barrel')).toBeInTheDocument();
  });

  it('4. NONE Option: selecting NONE disables photo mode while preserving other settings', () => {
    useUIStore.setState({ isPhotoModeSidebarOpen: true });
    act(() => {
      useFilterStore.getState().setActivePhotoModeId('crt');
      useFilterStore.getState().setActiveFilterId('noir');
      useFilterStore.getState().setActivePaletteId('sepia');
    });

    render(<PhotoModeSidebar />);

    // Select NONE
    const noneCard = screen.getByTestId('photo-mode-card-none');
    fireEvent.click(noneCard);

    expect(useFilterStore.getState().activePhotoModeId).toBe('none');
    // LOOK and PALETTE are preserved
    expect(useFilterStore.getState().activeFilterId).toBe('noir');
    expect(useFilterStore.getState().activePaletteId).toBe('sepia');
    // Controls are hidden for NONE
    expect(screen.queryByTestId('crt-controls')).not.toBeInTheDocument();
  });

  it('5. Dismissing Sidebar: clicking close button or pressing Escape closes the sidebar', () => {
    useUIStore.setState({ isPhotoModeSidebarOpen: true });
    const { rerender } = render(<PhotoModeSidebar />);

    // Escape closes sidebar
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useUIStore.getState().isPhotoModeSidebarOpen).toBe(false);

    // Reopen
    act(() => {
      useUIStore.setState({ isPhotoModeSidebarOpen: true });
    });
    rerender(<PhotoModeSidebar />);

    const closeBtn = screen.getByTestId('close-photo-mode-sidebar-btn');
    fireEvent.click(closeBtn);
    expect(useUIStore.getState().isPhotoModeSidebarOpen).toBe(false);
  });

  it('6. Coexistence: LOOK, PALETTE, TONE, and PHOTO MODE operate independently', () => {
    act(() => {
      useFilterStore.getState().setActiveFilterId('silver');
      useFilterStore.getState().setActivePaletteId('cyanotype');
      useFilterStore.getState().setAdjustmentOverride('exposure', 0.25);
      useFilterStore.getState().setActivePhotoModeId('night-vision');
    });

    expect(useFilterStore.getState().activeFilterId).toBe('silver');
    expect(useFilterStore.getState().activePaletteId).toBe('cyanotype');
    expect(useFilterStore.getState().adjustmentOverrides.exposure).toBe(0.25);
    expect(useFilterStore.getState().activePhotoModeId).toBe('night-vision');
  });
});
