import { motion } from "framer-motion";

interface RoboticsBackgroundProps {
  themeMode: "cyber" | "neural";
}

const FLOATING_NODES = [
  { id: 1, x: "8%", y: "18%", size: 5, delay: 0, duration: 7 },
  { id: 2, x: "22%", y: "74%", size: 4, delay: 1.2, duration: 9 },
  { id: 3, x: "45%", y: "14%", size: 6, delay: 0.6, duration: 8 },
  { id: 4, x: "68%", y: "82%", size: 5, delay: 2.1, duration: 10 },
  { id: 5, x: "84%", y: "26%", size: 6, delay: 0.9, duration: 7.5 },
  { id: 6, x: "91%", y: "64%", size: 4, delay: 1.8, duration: 8.5 },
  { id: 7, x: "34%", y: "42%", size: 3, delay: 2.6, duration: 11 },
  { id: 8, x: "76%", y: "48%", size: 4, delay: 0.4, duration: 9.5 },
];

export function RoboticsBackground({ themeMode }: RoboticsBackgroundProps) {
  const isNeural = themeMode === "neural";

  return (
    <div className="robo-bg" aria-hidden="true">
      {/* Animated subtle circuit grid */}
      <motion.div
        className="robo-grid"
        animate={{ backgroundPosition: ["0px 0px", "44px 44px"] }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
      />

      {/* Ambient AI glow orbs */}
      <motion.div
        className={`robo-orb robo-orb-1 ${isNeural ? "is-neural" : ""}`}
        animate={{
          scale: [1, 1.14, 1],
          opacity: [0.42, 0.68, 0.42],
          x: [0, 30, 0],
          y: [0, -20, 0],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className={`robo-orb robo-orb-2 ${isNeural ? "is-neural" : ""}`}
        animate={{
          scale: [1.08, 0.96, 1.08],
          opacity: [0.35, 0.6, 0.35],
          x: [0, -28, 0],
          y: [0, 22, 0],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Rotating robotic telemetry HUD rings */}
      <svg className="robo-hud-rings" viewBox="0 0 600 600" fill="none">
        <motion.circle
          cx="300"
          cy="300"
          r="250"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="12 18 4 18"
          opacity="0.22"
          animate={{ rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "300px 300px" }}
        />
        <motion.circle
          cx="300"
          cy="300"
          r="195"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="48 24 8 24"
          opacity="0.18"
          animate={{ rotate: -360 }}
          transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "300px 300px" }}
        />
        <motion.circle
          cx="300"
          cy="300"
          r="130"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 10"
          opacity="0.24"
          animate={{ rotate: 360 }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "300px 300px" }}
        />
        {/* Crosshair ticks */}
        <line x1="300" y1="24" x2="300" y2="54" stroke="currentColor" strokeWidth="1" opacity="0.25" />
        <line x1="300" y1="546" x2="300" y2="576" stroke="currentColor" strokeWidth="1" opacity="0.25" />
        <line x1="24" y1="300" x2="54" y2="300" stroke="currentColor" strokeWidth="1" opacity="0.25" />
        <line x1="546" y1="300" x2="576" y2="300" stroke="currentColor" strokeWidth="1" opacity="0.25" />
      </svg>

      {/* Neural telemetry connection lines */}
      <svg className="robo-circuit-lines" viewBox="0 0 1200 700" preserveAspectRatio="none" fill="none">
        <motion.path
          d="M 40 160 L 220 160 L 280 220 L 520 220 L 590 150 L 920 150"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeDasharray="8 12"
          opacity="0.2"
          animate={{ strokeDashoffset: [0, -120] }}
          transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
        />
        <motion.path
          d="M 1160 540 L 940 540 L 870 470 L 610 470 L 540 530 L 180 530"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeDasharray="10 14"
          opacity="0.18"
          animate={{ strokeDashoffset: [0, 120] }}
          transition={{ duration: 11, repeat: Infinity, ease: "linear" }}
        />
      </svg>

      {/* Floating sensor particles */}
      {FLOATING_NODES.map((node) => (
        <motion.span
          key={node.id}
          className="robo-node"
          style={{
            left: node.x,
            top: node.y,
            width: node.size,
            height: node.size,
          }}
          animate={{
            y: [0, -18, 0],
            opacity: [0.25, 0.85, 0.25],
            scale: [1, 1.35, 1],
          }}
          transition={{
            duration: node.duration,
            delay: node.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Subtle robotic scanner laser sweep */}
      <motion.div
        className="robo-scanline"
        animate={{ y: ["-10vh", "110vh"] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}

