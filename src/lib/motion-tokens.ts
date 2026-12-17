export const motionTokens = {
  spring: {
    morph: { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 },
    smooth: { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 },
  },
  duration: {
    instant: 0.14,
    standard: 0.22,
  },
  ease: {
    enter: [0.16, 1, 0.3, 1],
    standard: [0.4, 0, 0.2, 1],
  },
} as const;
