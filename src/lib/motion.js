// Shared easing curves.
export const easing = {
  smooth: [0.22, 1, 0.36, 1],
  enter: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
};

// Consistent animation durations in seconds.
export const duration = {
  fast: 0.2,
  normal: 0.35,
  slow: 0.55,
  reveal: 0.7,
  pageExit: 0.25,
  sidebar: 0.35,
};

// Shared spring configurations.
export const springs = {
  snappy: {
    type: "spring",
    stiffness: 320,
    damping: 30,
    mass: 0.8,
  },

  smooth: {
    type: "spring",
    stiffness: 220,
    damping: 28,
    mass: 1,
  },

  layout: {
    type: "spring",
    stiffness: 280,
    damping: 32,
    mass: 1,
  },
};

// Full-page transitions use opacity only to avoid
// unnecessary transforms on large application surfaces.
export const pageVariants = {
  initial: {
    opacity: 0,
  },

  animate: {
    opacity: 1,
    transition: {
      duration: duration.slow,
      ease: easing.smooth,
    },
  },

  exit: {
    opacity: 0,
    transition: {
      duration: duration.pageExit,
      ease: easing.exit,
    },
  },
};

// Authentication form transitions.
export const formVariants = {
  initial: {
    opacity: 0,
  },

  animate: {
    opacity: 1,
    transition: {
      duration: duration.normal,
      ease: easing.smooth,
    },
  },

  exit: {
    opacity: 0,
    transition: {
      duration: duration.fast,
      ease: easing.exit,
    },
  },
};

// Dashboard tab transitions.
export const tabVariants = {
  initial: {
    opacity: 0,
    y: 4,
  },

  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.normal,
      ease: easing.smooth,
    },
  },

  exit: {
    opacity: 0,
    transition: {
      duration: 0.15,
      ease: easing.exit,
    },
  },
};

// Simple opacity transition.
export const fadeVariants = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,
    transition: {
      duration: duration.normal,
      ease: easing.smooth,
    },
  },
};

// Reveal content with a subtle upward movement.
export const revealVariants = {
  hidden: {
    opacity: 0,
    y: 16,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.reveal,
      ease: easing.smooth,
    },
  },
};

// Reveal groups of elements in sequence.
export const staggerContainer = {
  hidden: {},

  visible: {
    transition: {
      delayChildren: 0.1,
      staggerChildren: 0.12,
    },
  },
};

// Individual elements within a staggered group.
export const staggerItem = {
  hidden: {
    opacity: 0,
    y: 12,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.slow,
      ease: easing.smooth,
    },
  },
};

// Dashboard preview uses a fade and subtle movement
// without scaling the entire dashboard surface.
export const previewVariants = {
  hidden: {
    opacity: 0,
    y: 16,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: easing.smooth,
    },
  },
};

// Subtle interactive feedback.
export const interactions = {
  button: {
    whileHover: {
      y: -1,
    },
    whileTap: {
      scale: 0.98,
    },
    transition: springs.snappy,
  },

  card: {
    whileHover: {
      y: -3,
    },
    transition: springs.smooth,
  },

  iconButton: {
    whileTap: {
      scale: 0.95,
    },
    transition: springs.snappy,
  },
};

// Sidebar active navigation indicator.
export const sidebarIndicatorTransition = springs.layout;

// Reveal sections once they enter the viewport.
export const revealViewport = {
  once: true,
  amount: 0.15,
};

// Motion-free alternatives for accessibility.
export const reducedMotionVariants = {
  initial: {
    opacity: 1,
  },

  animate: {
    opacity: 1,
    transition: {
      duration: 0,
    },
  },

  exit: {
    opacity: 1,
    transition: {
      duration: 0,
    },
  },
};

export const reducedMotionRevealVariants = {
  hidden: {
    opacity: 1,
  },

  visible: {
    opacity: 1,
    transition: {
      duration: 0,
    },
  },
};