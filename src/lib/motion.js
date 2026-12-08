// Shared easing curves.
export const easing = {
  smooth: [0.22, 1, 0.36, 1],
  enter: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
};

// Consistent animation durations in seconds.
export const duration = {
  fast: 0.15,
  normal: 0.25,
  slow: 0.4,
  reveal: 0.6,
};

// Shared spring configurations.
export const springs = {
  snappy: {
    type: "spring",
    stiffness: 400,
    damping: 35,
    mass: 0.8,
  },

  smooth: {
    type: "spring",
    stiffness: 260,
    damping: 30,
    mass: 1,
  },

  layout: {
    type: "spring",
    stiffness: 350,
    damping: 35,
  },
};

// Public page transitions.
export const pageVariants = {
  initial: {
    opacity: 0,
    y: 12,
  },

  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.slow,
      ease: easing.enter,
    },
  },

  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: duration.fast,
      ease: easing.exit,
    },
  },
};

// Faster transitions for dashboard tabs.
export const tabVariants = {
  initial: {
    opacity: 0,
    y: 6,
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
    y: -4,
    transition: {
      duration: 0.12,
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
    y: 20,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.reveal,
      ease: easing.enter,
    },
  },
};

// Reveal groups of elements in sequence.
export const staggerContainer = {
  hidden: {},

  visible: {
    transition: {
      delayChildren: 0.08,
      staggerChildren: 0.1,
    },
  },
};

// Individual elements within a staggered group.
export const staggerItem = {
  hidden: {
    opacity: 0,
    y: 16,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.slow,
      ease: easing.enter,
    },
  },
};

// Landing page dashboard preview.
export const previewVariants = {
  hidden: {
    opacity: 0,
    y: 24,
    scale: 0.98,
  },

  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.7,
      ease: easing.enter,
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
      y: -4,
    },
    transition: springs.smooth,
  },

  iconButton: {
    whileTap: {
      scale: 0.92,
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