import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, type FormEvent } from "react";
import "./App.css";
import { RiskGauge } from "./components/RiskGauge";
import { RoboticsBackground } from "./components/RoboticsBackground";
import { fetchModelInfo, submitPrediction } from "./services/api";
import type {
  ModelInfoResponse,
  PredictionResponse,
  ProductType,
  SensorReadingRequest,
} from "./types/prediction";

type PresetKey = "normal" | "warning" | "critical";
type ThemeMode = "cyber" | "neural";

const PRESETS: Record<PresetKey, { label: string; reading: SensorReadingRequest }> = {
  normal: {
    label: "Normal Baseline",
    reading: {
      asset_id: "DEMO-MILL-01",
      product_type: "M",
      air_temperature_k: 298.5,
      process_temperature_k: 309.0,
      rotational_speed_rpm: 1540,
      torque_nm: 41.2,
      tool_wear_min: 45,
    },
  },
  warning: {
    label: "Warning Drift",
    reading: {
      asset_id: "DEMO-CNC-02",
      product_type: "L",
      air_temperature_k: 302.2,
      process_temperature_k: 310.6,
      rotational_speed_rpm: 1380,
      torque_nm: 54.0,
      tool_wear_min: 185,
    },
  },
  critical: {
    label: "Critical Overstrain",
    reading: {
      asset_id: "DEMO-LATHE-03",
      product_type: "L",
      air_temperature_k: 303.6,
      process_temperature_k: 311.4,
      rotational_speed_rpm: 1240,
      torque_nm: 67.5,
      tool_wear_min: 225,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.07,
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>("cyber");
  const [form, setForm] = useState<SensorReadingRequest>(PRESETS.normal.reading);
  const [activePreset, setActivePreset] = useState<PresetKey | null>("normal");
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [latestResult, setLatestResult] = useState<PredictionResponse | null>(null);
  const [history, setHistory] = useState<PredictionResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModelInfo()
      .then(setModelInfo)
      .catch(() => {
        // Handled gracefully if backend is offline or starting up
      });
  }, []);

  const updateField = <K extends keyof SensorReadingRequest>(
    key: K,
    value: SensorReadingRequest[K]
  ) => {
    setActivePreset(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (key: PresetKey) => {
    setActivePreset(key);
    setForm(PRESETS[key].reading);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.asset_id.trim()) {
      setError("Demo Asset ID is required.");
      return;
    }

    setLoading(true);
    try {
      const prediction = await submitPrediction(form);
      setLatestResult(prediction);
      setHistory((prev) => [prediction, ...prev.slice(0, 19)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach inference API.");
    } finally {
      setLoading(false);
    }
  };

  const normalCount = history.filter((h) => h.alert_level === "NORMAL").length;
  const warningCount = history.filter((h) => h.alert_level === "WARNING").length;
  const criticalCount = history.filter((h) => h.alert_level === "CRITICAL").length;

  const tempDiffK = form.process_temperature_k - form.air_temperature_k;
  const mechanicalPowerW = form.torque_nm * form.rotational_speed_rpm * ((2 * Math.PI) / 60);
  const wearTorqueProduct = form.tool_wear_min * form.torque_nm;

  const maxAbsImpact = latestResult?.top_contributing_factors.length
    ? Math.max(...latestResult.top_contributing_factors.map((f) => Math.abs(f.impact)), 0.01)
    : 0.01;

  return (
    <div className="app-shell" data-theme={themeMode}>
      <RoboticsBackground themeMode={themeMode} />

      <div className="container">
        <motion.header
          className="header hud-panel"
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="hud-corner hud-tl" aria-hidden="true" />
          <span className="hud-corner hud-br" aria-hidden="true" />

          <div className="header-brand">
            <motion.div
              className="brand-icon"
              animate={{
                boxShadow: [
                  "0 0 0 0 rgba(34, 211, 238, 0.22)",
                  "0 0 22px 2px rgba(34, 211, 238, 0.34)",
                  "0 0 0 0 rgba(34, 211, 238, 0.22)",
                ],
              }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden="true"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="4" y="6" width="16" height="12" rx="3" stroke="currentColor" strokeWidth="1.7" />
                <path d="M9 6V3.5M15 6V3.5M2 12h2M20 12h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                <circle cx="9.5" cy="11.5" r="1.4" fill="currentColor" />
                <circle cx="14.5" cy="11.5" r="1.4" fill="currentColor" />
                <path d="M9 15h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </motion.div>
            <div>
              <div className="header-eyebrow">
                <span className="ai-chip">AI CORE v2</span>
                <span>EAM ROBOTIC TELEMETRY</span>
                <span className="eyebrow-sep">•</span>
                <span>AI4I 2020 BENCHMARK</span>
              </div>
              <h1>Predictive Maintenance &amp; Anomaly Monitor</h1>
            </div>
          </div>

          <div className="header-controls">
            <div className="theme-switcher" role="group" aria-label="AI theme mode">
              {(
                [
                  { id: "cyber", label: "Cyber Robotics" },
                  { id: "neural", label: "Neural AI" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`theme-btn ${themeMode === mode.id ? "is-selected" : ""}`}
                  onClick={() => setThemeMode(mode.id)}
                >
                  {themeMode === mode.id && (
                    <motion.span
                      layoutId="active-theme-pill"
                      className="theme-pill-bg"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    />
                  )}
                  <span className="theme-btn-label">{mode.label}</span>
                </button>
              ))}
            </div>

            <div className={`model-badge ${modelInfo ? "is-online" : "is-connecting"}`}>
              <span className="status-dot" aria-hidden="true" />
              {modelInfo ? (
                <div className="model-badge-text">
                  <strong>{modelInfo.model_name}</strong>
                  <span>
                    v{modelInfo.model_version} · Warn{" "}
                    {Math.round(modelInfo.thresholds.warning * 100)}% · Crit{" "}
                    {Math.round(modelInfo.thresholds.critical * 100)}%
                  </span>
                </div>
              ) : (
                <span>API Connecting…</span>
              )}
            </div>
          </div>
        </motion.header>

        <section className="kpi-grid" aria-label="Session summary metrics">
          {[
            {
              key: "total",
              label: "Readings Evaluated",
              value: history.length,
              badge: "LIVE",
              cls: "kpi-total",
            },
            {
              key: "normal",
              label: "Normal Status",
              value: normalCount,
              dot: "kpi-dot-normal",
              cls: "kpi-normal",
            },
            {
              key: "warning",
              label: "Warning Alerts",
              value: warningCount,
              dot: "kpi-dot-warning",
              cls: "kpi-warning",
            },
            {
              key: "critical",
              label: "Critical Alerts",
              value: criticalCount,
              dot: "kpi-dot-critical",
              cls: "kpi-critical",
            },
          ].map((kpi, idx) => (
            <motion.div
              key={kpi.key}
              custom={idx}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              whileHover={{ y: -3, transition: { duration: 0.18 } }}
              className={`kpi-card ${kpi.cls}`}
            >
              <div className="kpi-top">
                <span className="kpi-label">{kpi.label}</span>
                {kpi.badge ? (
                  <span className="kpi-chip">{kpi.badge}</span>
                ) : (
                  <span className={`kpi-dot ${kpi.dot}`} />
                )}
              </div>
              <motion.div
                key={kpi.value}
                initial={{ scale: 0.92, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="kpi-value"
              >
                {kpi.value}
              </motion.div>
            </motion.div>
          ))}
        </section>

        <div className="main-grid">
          <motion.section
            custom={4}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="card hud-panel"
          >
            <span className="hud-corner hud-tl" aria-hidden="true" />
            <span className="hud-corner hud-br" aria-hidden="true" />

            <div className="card-header">
              <div>
                <h2>Equipment Telemetry Input</h2>
                <p className="card-caption">
                  Select a robotic telemetry preset or tune live sensor parameters
                </p>
              </div>
            </div>

            <div className="preset-row" role="group" aria-label="Telemetry presets">
              {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                <motion.button
                  key={key}
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`preset-btn preset-${key} ${activePreset === key ? "is-active" : ""}`}
                  onClick={() => applyPreset(key)}
                >
                  <span className="preset-dot" aria-hidden="true" />
                  {PRESETS[key].label}
                </motion.button>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="asset_id">Demo Asset ID</label>
                  <div className="input-wrap">
                    <input
                      id="asset_id"
                      type="text"
                      value={form.asset_id}
                      onChange={(e) => updateField("asset_id", e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="product_type">Product Quality Variant</label>
                  <div className="input-wrap">
                    <select
                      id="product_type"
                      value={form.product_type}
                      onChange={(e) => updateField("product_type", e.target.value as ProductType)}
                    >
                      <option value="L">L — Low Quality Variant</option>
                      <option value="M">M — Medium Quality Variant</option>
                      <option value="H">H — High Quality Variant</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="air_temp">
                    Air Temperature <span className="range-hint">250–350</span>
                  </label>
                  <div className="input-wrap has-unit">
                    <input
                      id="air_temp"
                      type="number"
                      step="0.1"
                      min={250}
                      max={350}
                      value={form.air_temperature_k}
                      onChange={(e) => updateField("air_temperature_k", Number(e.target.value))}
                      required
                    />
                    <span className="unit-tag">K</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="process_temp">
                    Process Temperature <span className="range-hint">250–400</span>
                  </label>
                  <div className="input-wrap has-unit">
                    <input
                      id="process_temp"
                      type="number"
                      step="0.1"
                      min={250}
                      max={400}
                      value={form.process_temperature_k}
                      onChange={(e) =>
                        updateField("process_temperature_k", Number(e.target.value))
                      }
                      required
                    />
                    <span className="unit-tag">K</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="rpm">
                    Rotational Speed <span className="range-hint">500–4000</span>
                  </label>
                  <div className="input-wrap has-unit">
                    <input
                      id="rpm"
                      type="number"
                      step="1"
                      min={500}
                      max={4000}
                      value={form.rotational_speed_rpm}
                      onChange={(e) => updateField("rotational_speed_rpm", Number(e.target.value))}
                      required
                    />
                    <span className="unit-tag">rpm</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="torque">
                    Torque <span className="range-hint">0–150</span>
                  </label>
                  <div className="input-wrap has-unit">
                    <input
                      id="torque"
                      type="number"
                      step="0.1"
                      min={0}
                      max={150}
                      value={form.torque_nm}
                      onChange={(e) => updateField("torque_nm", Number(e.target.value))}
                      required
                    />
                    <span className="unit-tag">Nm</span>
                  </div>
                </div>

                <div className="form-group form-group-full">
                  <label htmlFor="wear">
                    Cumulative Tool Wear <span className="range-hint">0–500</span>
                  </label>
                  <div className="input-wrap has-unit">
                    <input
                      id="wear"
                      type="number"
                      step="1"
                      min={0}
                      max={500}
                      value={form.tool_wear_min}
                      onChange={(e) => updateField("tool_wear_min", Number(e.target.value))}
                      required
                    />
                    <span className="unit-tag">min</span>
                  </div>
                </div>
              </div>

              <div className="derived-strip" aria-label="Engineered physics feature preview">
                <div className="derived-title">Derived Physics Signals</div>
                <div className="derived-metrics">
                  <div>
                    <span>ΔT Thermal</span>
                    <strong>{tempDiffK.toFixed(1)} K</strong>
                  </div>
                  <div>
                    <span>Mech. Power</span>
                    <strong>{Math.round(mechanicalPowerW).toLocaleString()} W</strong>
                  </div>
                  <div>
                    <span>Wear × Torque</span>
                    <strong>{Math.round(wearTorqueProduct).toLocaleString()} min·Nm</strong>
                  </div>
                </div>
              </div>

              <motion.button
                type="submit"
                className="btn-primary"
                disabled={loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                {loading ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Running AI Inference…
                  </>
                ) : (
                  "Run Failure Risk Assessment"
                )}
              </motion.button>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="error-box"
                  >
                    Error: {error}
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </motion.section>

          <motion.section
            custom={5}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="card hud-panel"
          >
            <span className="hud-corner hud-tl" aria-hidden="true" />
            <span className="hud-corner hud-br" aria-hidden="true" />

            <div className="card-header">
              <div>
                <h2>AI Assessment &amp; SHAP Explainability</h2>
                <p className="card-caption">
                  Real-time failure probability and local TreeExplainer feature drivers
                </p>
              </div>
              {latestResult && (
                <motion.span
                  key={latestResult.alert_level}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`pill alert-${latestResult.alert_level}`}
                >
                  {latestResult.alert_level}
                </motion.span>
              )}
            </div>

            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="scanning"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="ai-scanning-state"
                >
                  <motion.div
                    className="scan-beam"
                    animate={{ top: ["12%", "82%", "12%"] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <div className="scan-core">
                    <motion.div
                      className="scan-ring"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                  <h3>Analyzing Telemetry Tensor…</h3>
                  <p>Evaluating RandomForest pipeline and computing local SHAP attributions.</p>
                </motion.div>
              ) : !latestResult ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="empty-state"
                >
                  <motion.div
                    className="empty-icon"
                    animate={{ scale: [1, 1.07, 1] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    aria-hidden="true"
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
                      <path
                        d="M12 7v5l3 2"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </motion.div>
                  <h3>AI Telemetry Standby</h3>
                  <p>
                    Select a sample profile or tune sensor values on the left, then run an
                    assessment to inspect failure risk and local SHAP drivers.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={latestResult.predicted_at_utc + latestResult.asset_id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="assessment-body"
                >
                  <RiskGauge
                    probability={latestResult.failure_probability}
                    alertLevel={latestResult.alert_level}
                    decisionThreshold={latestResult.decision_threshold}
                  />

                  <div className={`alert-banner alert-${latestResult.alert_level}`}>
                    <strong>{latestResult.asset_id}</strong> — {latestResult.explanation_summary}
                  </div>

                  <div className="meta-chips">
                    <div className="meta-chip">
                      <span>Predicted Class</span>
                      <strong>
                        {latestResult.predicted_failure === 1 ? "Failure (1)" : "No Failure (0)"}
                      </strong>
                    </div>
                    <div className="meta-chip">
                      <span>Model</span>
                      <strong>
                        {latestResult.model_name} (v{latestResult.model_version})
                      </strong>
                    </div>
                    <div className="meta-chip">
                      <span>Evaluated (UTC)</span>
                      <strong className="mono">{latestResult.predicted_at_utc}</strong>
                    </div>
                  </div>

                  {latestResult.top_contributing_factors.length > 0 && (
                    <div className="shap-section">
                      <div className="shap-header">
                        <strong>Top Local SHAP Feature Drivers</strong>
                        <span>Statistical contribution (not causation)</span>
                      </div>
                      <ul className="factor-list">
                        {latestResult.top_contributing_factors.map((f, index) => {
                          const widthPct = Math.max(
                            10,
                            Math.round((Math.abs(f.impact) / maxAbsImpact) * 100)
                          );
                          const isRisk = f.impact > 0;
                          return (
                            <motion.li
                              key={f.feature}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.08, duration: 0.3 }}
                              className="factor-item"
                            >
                              <div className="factor-row">
                                <span className="factor-name">{f.feature}</span>
                                <span
                                  className={`factor-delta ${isRisk ? "is-risk" : "is-safe"}`}
                                >
                                  {isRisk ? `+${f.impact.toFixed(3)}` : f.impact.toFixed(3)}{" "}
                                  <small>({isRisk ? "↑ risk" : "↓ risk"})</small>
                                </span>
                              </div>
                              <div className="factor-bar-track">
                                <motion.div
                                  className={`factor-bar-fill ${isRisk ? "is-risk" : "is-safe"}`}
                                  initial={{ width: "0%" }}
                                  animate={{ width: `${widthPct}%` }}
                                  transition={{
                                    delay: 0.1 + index * 0.08,
                                    duration: 0.55,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                />
                              </div>
                            </motion.li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        </div>

        <motion.section
          custom={6}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="card hud-panel"
        >
          <span className="hud-corner hud-tl" aria-hidden="true" />
          <span className="hud-corner hud-br" aria-hidden="true" />

          <div className="card-header">
            <div>
              <h2>Session Prediction History</h2>
              <p className="card-caption">Most recent 20 assessments in the current session</p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setHistory([]);
                  setLatestResult(null);
                }}
              >
                Clear History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="history-empty">No assessments recorded in this session yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp (UTC)</th>
                    <th>Demo Asset ID</th>
                    <th>Failure Probability</th>
                    <th>Alert Level</th>
                    <th>Model</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {history.map((item, idx) => (
                      <motion.tr
                        key={`${item.predicted_at_utc}-${item.asset_id}-${idx}`}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <td className="mono">{item.predicted_at_utc}</td>
                        <td>
                          <strong>{item.asset_id}</strong>
                        </td>
                        <td>
                          <div className="prob-cell">
                            <span className="mono">
                              {(item.failure_probability * 100).toFixed(1)}%
                            </span>
                            <div className="mini-bar-track">
                              <div
                                className={`mini-bar-fill bar-${item.alert_level}`}
                                style={{
                                  width: `${Math.round(item.failure_probability * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`pill alert-${item.alert_level}`}>{item.alert_level}</span>
                        </td>
                        <td className="mono">v{item.model_version}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </motion.section>

        <p className="disclaimer">
          Demonstration Notice: All asset identifiers, telemetry values, and alert thresholds are
          synthetic benchmark demonstrations using the UCI AI4I 2020 dataset and do not represent
          live factory machinery or certified operational safety limits.
        </p>
      </div>
    </div>
  );
}

export default App;
