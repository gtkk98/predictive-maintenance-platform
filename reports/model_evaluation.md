# Final Held-Out Test Evaluation Report

- **Model:** `RandomForest (Balanced)` (v0.1.0)
- **Decision Threshold:** `0.5`
- **Test Set Size:** `2000` records (68 failures)

## Held-Out Test Metrics
| Metric | Value |
| :--- | :--- |
| **Precision** | `0.76` |
| **Recall** | `0.8382` |
| **F1-Score** | `0.7972` |
| **ROC-AUC** | `0.9687` |
| **PR-AUC (Average Precision)** | `0.8496` |
| **True Positives (TP)** | `57` |
| **False Positives (FP)** | `18` |
| **True Negatives (TN)** | `1914` |
| **False Negatives (FN)** | `11` |

## Known Limitations
1. **Synthetic Benchmark Data:** AI4I 2020 simulates industrial milling equipment; thresholds and probabilities do not represent certified real-world safety limits.
2. **Static Snapshot Classification:** Predicts immediate failure state rather than Remaining Useful Life (RUL) over sequential time-series windows.
