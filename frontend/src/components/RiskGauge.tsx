import { motion } from "framer-motion";
import type { AlertLevel } from "../types/prediction";

interface RiskGaugeProps {
  probability: number;
  alertLevel: AlertLevel;
  decisionThreshold: number;
}

const ALERT_COLORS: Record<AlertLevel, { stroke: string; glow: string; label: string }> = {
  NORMAL: {
    stroke: "#10b981",
    glow: "rgba(16, 185, 129, 0.42)",
    label: "Nominal Operation",
  },
  WARNING: {
    stroke: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.42)",
    label: "Elevated Risk",
  },
  CRITICAL: {
    stroke: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.48)",
    label: "Critical Anomaly",
  },
};

export function RiskGauge({
  probability,
  alertLevel,
  decisionThreshold,
}: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(1, probability));
  const pct = (clamped * 100).toFixed(1);
  const radius = 72;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const palette = ALERT_COLORS[alertLevel];

  const angleRad = Math.PI * (1 - Math.max(0, Math.min(1, decisionThreshold)));
  const cx = 92;
  const cy = 86;
  const markerX = cx + radius * Math.cos(angleRad);
  const markerY = cy - radius * Math.sin(angleRad);

  return (
    <div className="gauge-wrap">
      <svg
        viewBox="0 0 184 106"
        className="gauge-svg"
        role="img"
        aria-label={`Failure probability ${pct}% (${alertLevel})`}
      >
        {/* Outer robotic telemetry ticks */}
        <path
          d={`M ${cx - radius - 9} ${cy} A ${radius + 9} ${radius + 9} 0 0 1 ${cx + radius + 9} ${cy}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="1.2"
          strokeDasharray="2 7"
        />

        {/* Track arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Animated active value arc */}
        <motion.path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke={palette.stroke}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          style={{
            filter: `drop-shadow(0 0 10px ${palette.glow})`,
          }}
        />

        {/* Decision threshold tick */}
        <motion.circle
          cx={markerX}
          cy={markerY}
          r="4"
          fill="#f8fafc"
          stroke="#070b14"
          strokeWidth="1.5"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.25, type: "spring", stiffness: 260, damping: 18 }}
        />

        {/* Center probability readout */}
        <motion.text
          key={pct}
          x={cx}
          y={66}
          textAnchor="middle"
          className="gauge-value"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {pct}%
        </motion.text>
        <text x={cx} y={85} textAnchor="middle" className="gauge-sublabel">
          {palette.label}
        </text>
      </svg>

      <div className="gauge-scale">
        <span>0%</span>
        <span>Decision Gate: {(decisionThreshold * 100).toFixed(0)}%</span>
        <span>100%</span>
      </div>
    </div>
  );
}
