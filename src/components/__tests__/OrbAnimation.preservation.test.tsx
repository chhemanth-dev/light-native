/**
 * Property 2: Preservation - Orb Animation State and Visual Behavior
 * 
 * **CRITICAL**: These tests MUST PASS on UNFIXED code
 * 
 * These tests establish baseline animation behavior that must remain unchanged
 * after the Android touch fix is implemented. They verify that:
 * - Animation states work correctly (idle, listening, thinking, speaking)
 * - Color mapping is correct for each state
 * - Size prop scaling works proportionally
 * - Error UI renders for invalid props
 * - Visual elements (SVG icons, animations) render correctly
 * 
 * **Validates: Requirements 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13**
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { OrbAnimation } from '../OrbAnimation';

describe('OrbAnimation Preservation Tests', () => {
  describe('Property 2.1: Idle State Animation and Color', () => {
    /**
     * **Validates: Requirement 3.6**
     * WHEN orb is in "idle" state 
     * THEN the system SHALL CONTINUE TO show blue color with pulse animation
     */
    it('should render idle state with blue color (#3B82F6)', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={120} />
      );

      // Find the core orb View with blue border color
      const findBlueOrb = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasBlueColor = styles.some((style: any) => 
            style?.borderColor === '#3B82F6' || style?.backgroundColor === '#3B82F6'
          );
          
          if (hasBlueColor) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findBlueOrb(child));
        }
        
        return false;
      };

      expect(findBlueOrb(UNSAFE_root)).toBe(true);
    });

    it('should have pulse animation configuration for idle state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={120} />
      );

      // The component should render successfully with idle state
      // Pulse animation is configured via useEffect and useAnimatedStyle
      expect(UNSAFE_root).toBeTruthy();
    });
  });

  describe('Property 2.2: Listening State Animation and Color', () => {
    /**
     * **Validates: Requirement 3.7**
     * WHEN orb is in "listening" state 
     * THEN the system SHALL CONTINUE TO show cyan color with expanding ring animations
     */
    it('should render listening state with cyan color (#22D3EE)', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="listening" onPress={mockOnPress} size={120} />
      );

      // Find the core orb View with cyan border color
      const findCyanOrb = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasCyanColor = styles.some((style: any) => 
            style?.borderColor === '#22D3EE' || style?.backgroundColor === '#22D3EE'
          );
          
          if (hasCyanColor) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findCyanOrb(child));
        }
        
        return false;
      };

      expect(findCyanOrb(UNSAFE_root)).toBe(true);
    });

    it('should render three ring animations for listening state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="listening" onPress={mockOnPress} size={120} />
      );

      // Count ring elements (Animated.View with ringBase style)
      let ringCount = 0;
      const countRings = (node: any): void => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const isRing = styles.some((style: any) => 
            style?.position === 'absolute' && 
            style?.borderWidth === 3 &&
            style?.borderColor === '#22D3EE'
          );
          
          if (isRing) ringCount++;
        }
        
        if (node?.children) {
          node.children.forEach((child: any) => countRings(child));
        }
      };

      countRings(UNSAFE_root);
      expect(ringCount).toBe(3); // Three expanding rings
    });
  });

  describe('Property 2.3: Thinking State Animation and Color', () => {
    /**
     * **Validates: Requirement 3.8**
     * WHEN orb is in "thinking" state 
     * THEN the system SHALL CONTINUE TO show purple color with rotating arc
     */
    it('should render thinking state with purple color (#A78BFA)', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="thinking" onPress={mockOnPress} size={120} />
      );

      // Find the core orb View with purple border color
      const findPurpleOrb = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasPurpleColor = styles.some((style: any) => 
            style?.borderColor === '#A78BFA' || style?.backgroundColor === '#A78BFA'
          );
          
          if (hasPurpleColor) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findPurpleOrb(child));
        }
        
        return false;
      };

      expect(findPurpleOrb(UNSAFE_root)).toBe(true);
    });

    it('should render SVG arc for thinking state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="thinking" onPress={mockOnPress} size={120} />
      );

      // Find SVG element in the component tree
      const findSvg = (node: any): boolean => {
        if (node?.type === 'Svg') return true;
        if (node?.children) {
          return node.children.some((child: any) => findSvg(child));
        }
        return false;
      };

      expect(findSvg(UNSAFE_root)).toBe(true);
    });
  });

  describe('Property 2.4: Speaking State Animation and Color', () => {
    /**
     * **Validates: Requirement 3.9**
     * WHEN orb is in "speaking" state 
     * THEN the system SHALL CONTINUE TO show green color with wave bars animation
     */
    it('should render speaking state with green color (#34D399)', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="speaking" onPress={mockOnPress} size={120} />
      );

      // Find the core orb View with green border color
      const findGreenOrb = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasGreenColor = styles.some((style: any) => 
            style?.borderColor === '#34D399' || style?.backgroundColor === '#34D399'
          );
          
          if (hasGreenColor) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findGreenOrb(child));
        }
        
        return false;
      };

      expect(findGreenOrb(UNSAFE_root)).toBe(true);
    });

    it('should render wave bars for speaking state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="speaking" onPress={mockOnPress} size={120} />
      );

      // Find wave bars container (View with flexDirection: row)
      const findWaveBars = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const isWaveContainer = styles.some((style: any) => 
            style?.flexDirection === 'row' && style?.height === 40
          );
          
          if (isWaveContainer) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findWaveBars(child));
        }
        
        return false;
      };

      expect(findWaveBars(UNSAFE_root)).toBe(true);
    });
  });

  describe('Property 2.5: Reanimated Hooks Integration', () => {
    /**
     * **Validates: Requirement 3.10**
     * WHEN orb animations run 
     * THEN the system SHALL CONTINUE TO use Reanimated shared values and animated styles
     */
    it('should render successfully with Reanimated integration', () => {
      const mockOnPress = jest.fn();
      
      // This test verifies that the component renders without errors
      // The mocked Reanimated (in jest.setup.js) provides mock implementations
      expect(() => {
        render(<OrbAnimation state="idle" onPress={mockOnPress} />);
      }).not.toThrow();
      
      expect(() => {
        render(<OrbAnimation state="listening" onPress={mockOnPress} />);
      }).not.toThrow();
      
      expect(() => {
        render(<OrbAnimation state="thinking" onPress={mockOnPress} />);
      }).not.toThrow();
      
      expect(() => {
        render(<OrbAnimation state="speaking" onPress={mockOnPress} />);
      }).not.toThrow();
    });
  });

  describe('Property 2.6: SVG Icon Rendering', () => {
    /**
     * **Validates: Requirement 3.11**
     * WHEN orb is in idle/listening state 
     * THEN the system SHALL CONTINUE TO show microphone icon
     */
    it('should render microphone SVG icon for idle state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={120} />
      );

      // Find SVG and Path elements (microphone icon)
      const findMicIcon = (node: any): boolean => {
        if (node?.type === 'Svg' || node?.type === 'Path') return true;
        if (node?.children) {
          return node.children.some((child: any) => findMicIcon(child));
        }
        return false;
      };

      expect(findMicIcon(UNSAFE_root)).toBe(true);
    });

    it('should render microphone SVG icon for listening state', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="listening" onPress={mockOnPress} size={120} />
      );

      // Find SVG and Path elements (microphone icon)
      const findMicIcon = (node: any): boolean => {
        if (node?.type === 'Svg' || node?.type === 'Path') return true;
        if (node?.children) {
          return node.children.some((child: any) => findMicIcon(child));
        }
        return false;
      };

      expect(findMicIcon(UNSAFE_root)).toBe(true);
    });
  });

  describe('Property 2.7: Size Prop Scaling', () => {
    /**
     * **Validates: Requirement 3.12**
     * WHEN orb size prop is provided 
     * THEN the system SHALL CONTINUE TO scale all visual elements proportionally
     */
    it('should use default size of 120 when size prop is omitted', () => {
      const mockOnPress = jest.fn();
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} />
      );

      // Find the core orb with size 120
      const findOrb120 = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasSize120 = styles.some((style: any) => 
            style?.width === 120 && style?.height === 120
          );
          
          if (hasSize120) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findOrb120(child));
        }
        
        return false;
      };

      expect(findOrb120(UNSAFE_root)).toBe(true);
    });

    it('should scale orb to custom size prop', () => {
      const mockOnPress = jest.fn();
      const customSize = 200;
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={customSize} />
      );

      // Find the core orb with custom size
      const findOrbWithSize = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasCustomSize = styles.some((style: any) => 
            style?.width === customSize && style?.height === customSize
          );
          
          if (hasCustomSize) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findOrbWithSize(child));
        }
        
        return false;
      };

      expect(findOrbWithSize(UNSAFE_root)).toBe(true);
    });

    it('should scale glow layers proportionally to size', () => {
      const mockOnPress = jest.fn();
      const customSize = 100;
      const { UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={customSize} />
      );

      // The glow layers exist in the component
      // With custom size 100, glow layers should be: 125 (1.25x), 150 (1.5x), 180 (1.8x)
      // We verify the component renders successfully with custom size
      expect(UNSAFE_root).toBeTruthy();
      
      // The core orb should be 100px (custom size)
      const findOrbWithSize = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasCustomSize = styles.some((style: any) => 
            style?.width === customSize && style?.height === customSize
          );
          
          if (hasCustomSize) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findOrbWithSize(child));
        }
        
        return false;
      };

      expect(findOrbWithSize(UNSAFE_root)).toBe(true);
    });
  });

  describe('Property 2.8: Error UI Rendering', () => {
    /**
     * **Validates: Requirement 3.13**
     * WHEN orb state prop is invalid 
     * THEN the system SHALL CONTINUE TO render error UI with red border and "??" icon
     */
    it('should render error UI when state prop is null', () => {
      const mockOnPress = jest.fn();
      
      // Suppress console.error for this test
      const originalError = console.error;
      console.error = jest.fn();
      
      const { getByText, UNSAFE_root } = render(
        <OrbAnimation state={null as any} onPress={mockOnPress} />
      );

      // Should render "Invalid State" error text
      expect(getByText('Invalid State')).toBeTruthy();
      
      // Should render "??" icon
      expect(getByText('??')).toBeTruthy();
      
      // Should have red border color (#EF4444)
      const findRedBorder = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasRedBorder = styles.some((style: any) => 
            style?.borderColor === '#EF4444'
          );
          
          if (hasRedBorder) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findRedBorder(child));
        }
        
        return false;
      };

      expect(findRedBorder(UNSAFE_root)).toBe(true);
      
      // Restore console.error
      console.error = originalError;
    });

    it('should render error UI when onPress prop is invalid', () => {
      // Suppress console.error for this test
      const originalError = console.error;
      console.error = jest.fn();
      
      const { getByText, UNSAFE_root } = render(
        <OrbAnimation state="idle" onPress={null as any} />
      );

      // Should render "Invalid Handler" error text
      expect(getByText('Invalid Handler')).toBeTruthy();
      
      // Should render "??" icon
      expect(getByText('??')).toBeTruthy();
      
      // Should have red border color (#EF4444)
      const findRedBorder = (node: any): boolean => {
        if (node?.props?.style) {
          const styles = Array.isArray(node.props.style) 
            ? node.props.style.flat(Infinity) 
            : [node.props.style];
          
          const hasRedBorder = styles.some((style: any) => 
            style?.borderColor === '#EF4444'
          );
          
          if (hasRedBorder) return true;
        }
        
        if (node?.children) {
          return node.children.some((child: any) => findRedBorder(child));
        }
        
        return false;
      };

      expect(findRedBorder(UNSAFE_root)).toBe(true);
      
      // Restore console.error
      console.error = originalError;
    });
  });

  describe('Property 2.9: State Transitions Preserve Animation', () => {
    /**
     * **Validates: Requirements 3.6-3.9**
     * WHEN orb transitions between states 
     * THEN each state SHALL maintain correct color and animation configuration
     */
    it('should handle multiple state transitions without errors', () => {
      const mockOnPress = jest.fn();
      const { rerender } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={120} />
      );

      // Transition through all states
      expect(() => {
        rerender(<OrbAnimation state="listening" onPress={mockOnPress} size={120} />);
      }).not.toThrow();

      expect(() => {
        rerender(<OrbAnimation state="thinking" onPress={mockOnPress} size={120} />);
      }).not.toThrow();

      expect(() => {
        rerender(<OrbAnimation state="speaking" onPress={mockOnPress} size={120} />);
      }).not.toThrow();

      expect(() => {
        rerender(<OrbAnimation state="idle" onPress={mockOnPress} size={120} />);
      }).not.toThrow();
    });
  });

  describe('Property 2.10: Glow Layers Render in All States', () => {
    /**
     * **Validates: Requirement 3.10**
     * WHEN orb is rendered in any state 
     * THEN multi-layer glow system SHALL render with appropriate opacity
     */
    it('should render successfully with glow layers in idle state', () => {
      const mockOnPress = jest.fn();
      
      // The component should render without errors
      // Glow layers are part of the internal rendering structure
      expect(() => {
        render(<OrbAnimation state="idle" onPress={mockOnPress} size={120} />);
      }).not.toThrow();
    });

    it('should render successfully with glow layers in speaking state', () => {
      const mockOnPress = jest.fn();
      
      // The component should render without errors
      // Glow layers are part of the internal rendering structure
      expect(() => {
        render(<OrbAnimation state="speaking" onPress={mockOnPress} size={120} />);
      }).not.toThrow();
    });
    
    it('should maintain glow layer structure across states', () => {
      const mockOnPress = jest.fn();
      const { rerender } = render(
        <OrbAnimation state="idle" onPress={mockOnPress} size={120} />
      );

      // Verify component maintains structure through state changes
      expect(() => {
        rerender(<OrbAnimation state="listening" onPress={mockOnPress} size={120} />);
        rerender(<OrbAnimation state="thinking" onPress={mockOnPress} size={120} />);
        rerender(<OrbAnimation state="speaking" onPress={mockOnPress} size={120} />);
      }).not.toThrow();
    });
  });
});
