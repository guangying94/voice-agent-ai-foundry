import React, { useEffect, useRef, useState } from 'react';
import mojs from '@mojs/core';

interface BreathingCircleProps {
  isActive: boolean;
  isConnected: boolean;
}

export const BreathingCircle: React.FC<BreathingCircleProps> = ({ isActive, isConnected }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationsRef = useRef<{
    breathing?: any;
    ripples?: any;
    particles?: any;
    statusPulse?: any;
  }>({});
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize mo.js animations
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    // Main breathing circle animation with cheerful colors
    const breathingCircle = new mojs.Shape({
      parent: container,
      shape: 'circle',
      radius: { 48: 60 },
      fill: isConnected ? (isActive ? '#ff6b6b' : '#4ecdc4') : '#95a5a6',
      stroke: isConnected ? (isActive ? '#ff8e53' : '#45b7d1') : 'transparent',
      strokeWidth: 3,
      scale: { 1: 1.1, curve: 'sin.inOut' },
      opacity: { 0.9: 1, curve: 'sin.inOut' },
      duration: 2000,
      repeat: 999,
      isYoyo: true,
      easing: 'sin.inOut',
    });

    // Ripple effects for speaking with vibrant colors
    const ripple1 = new mojs.Shape({
      parent: container,
      shape: 'circle',
      radius: { 48: 120 },
      fill: 'transparent',
      stroke: '#ff6b6b',
      strokeWidth: { 4: 0 },
      opacity: { 0.7: 0 },
      duration: 2000,
      repeat: 999,
      delay: 0,
      easing: 'quart.out',
    });

    const ripple2 = new mojs.Shape({
      parent: container,
      shape: 'circle',
      radius: { 48: 100 },
      fill: 'transparent',
      stroke: '#ff8e53',
      strokeWidth: { 3: 0 },
      opacity: { 0.5: 0 },
      duration: 1500,
      repeat: 999,
      delay: 500,
      easing: 'quart.out',
    });

    // Floating particles around the circle when active - colorful variety
    const particles = [];
    const particleColors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3'];
    for (let i = 0; i < 8; i++) {
      const angle = (360 / 8) * i;
      const startX = 70 * Math.cos(angle * Math.PI / 180);
      const endX = 90 * Math.cos(angle * Math.PI / 180);
      const startY = 70 * Math.sin(angle * Math.PI / 180);
      const endY = 90 * Math.sin(angle * Math.PI / 180);
      
      const particle = new mojs.Shape({
        parent: container,
        shape: 'circle',
        radius: { 2: 5 },
        fill: particleColors[i % particleColors.length],
        x: { [startX]: endX },
        y: { [startY]: endY },
        opacity: { 0: 0.9, curve: 'sin.inOut' },
        duration: 3000,
        repeat: 999,
        delay: i * 200,
        isYoyo: true,
        easing: 'sin.inOut',
      });
      particles.push(particle);
    }

    // Status indicator pulse with cheerful colors
    const statusIndicator = new mojs.Shape({
      parent: container,
      shape: 'circle',
      radius: { 8: 12 },
      fill: isConnected ? '#feca57' : '#95a5a6',
      stroke: isConnected ? '#ff6b6b' : 'transparent',
      strokeWidth: 2,
      x: 50,
      y: -50,
      scale: { 1: 1.3, curve: 'sin.inOut' },
      opacity: { 0.8: 1, curve: 'sin.inOut' },
      duration: 1000,
      repeat: 999,
      isYoyo: true,
      easing: 'sin.inOut',
    });

    // Create timelines
    const breathingTimeline = new mojs.Timeline({
      repeat: 999,
    }).add(breathingCircle);

    const ripplesTimeline = new mojs.Timeline({
      repeat: 999,
    }).add(ripple1, ripple2);

    const particlesTimeline = new mojs.Timeline({
      repeat: 999,
    }).add(...particles);

    const statusTimeline = new mojs.Timeline({
      repeat: 999,
    }).add(statusIndicator);

    // Store animations
    animationsRef.current = {
      breathing: breathingTimeline,
      ripples: ripplesTimeline,
      particles: particlesTimeline,
      statusPulse: statusTimeline,
    };

    setIsInitialized(true);

    return () => {
      // Cleanup animations on unmount
      Object.values(animationsRef.current).forEach(animation => {
        if (animation) {
          animation.stop();
        }
      });
    };
  }, []);

  // Control animations based on state
  useEffect(() => {
    if (!isInitialized) return;

    const { breathing, ripples, particles, statusPulse } = animationsRef.current;

    if (isConnected) {
      breathing?.play();
      statusPulse?.play();

      if (isActive) {
        // AI is speaking - show ripples and particles
        ripples?.play();
        particles?.play();
      } else {
        // Connected but not speaking - stop ripples and particles
        ripples?.pause();
        particles?.pause();
      }
    } else {
      // Disconnected - stop all animations
      breathing?.pause();
      ripples?.pause();
      particles?.pause();
      statusPulse?.pause();
    }
  }, [isActive, isConnected, isInitialized]);

  // Update colors when state changes
  useEffect(() => {
    if (!isInitialized || !containerRef.current) return;

    // Note: Mo.js doesn't have a direct way to update colors dynamically
    // The colors are set during initialization based on the initial state
    // For dynamic color changes, we would need to recreate the animations
  }, [isActive, isConnected, isInitialized]);

  return (
    <div className="flex items-center justify-center h-32">
      <div 
        ref={containerRef}
        className="relative w-32 h-32 flex items-center justify-center"
        style={{ 
          background: 'transparent',
        }}
      >
        {/* Fallback for when mo.js is loading - also more colorful */}
        {!isInitialized && (
          <div 
            className={`
              w-24 h-24 rounded-full transition-all duration-300
              ${isConnected 
                ? isActive 
                  ? 'bg-gradient-to-br from-red-400 to-orange-400 animate-pulse shadow-lg shadow-red-400/50' 
                  : 'bg-gradient-to-br from-teal-400 to-blue-400 shadow-lg shadow-teal-400/50'
                : 'bg-gradient-to-br from-gray-400 to-gray-500 shadow-lg shadow-gray-400/50'
              }
            `}
          >
            {/* Status indicator dot for fallback */}
            <div 
              className={`
                absolute -top-1 -right-1 w-6 h-6 rounded-full border-2 border-white
                ${isConnected ? 'bg-gradient-to-br from-yellow-400 to-orange-400' : 'bg-gray-400'}
              `}
            />
          </div>
        )}
      </div>
    </div>
  );
};
