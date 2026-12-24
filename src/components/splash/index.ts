/**
 * Splash Animation System - Exports
 * 
 * This module provides two levels of splash animations:
 * 
 * 1. AdvancedSplashAnimation - Advanced cartoonistic animation with:
 *    - 3D particle systems
 *    - Morphing shapes
 *    - Character animations
 *    - Interactive gestures
 * 
 * 2. UltimateCartoonSplashAnimation - Maximum complexity animation with:
 *    - Custom GLSL shaders
 *    - Physics-based particles
 *    - Skeletal character animation
 *    - Multi-layer parallax
 *    - Cinematic camera movements
 * 
 * Usage:
 * ```tsx
 * import { UltimateCartoonSplashAnimation } from './components/splash';
 * 
 * <UltimateCartoonSplashAnimation 
 *   onComplete={() => {
 *     // Navigate to main app
 *   }}
 * />
 * ```
 */

export { AdvancedSplashAnimation } from './AdvancedSplashAnimation';
export { UltimateCartoonSplashAnimation } from './UltimateCartoonSplashAnimation';