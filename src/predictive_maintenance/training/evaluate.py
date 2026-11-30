import json
from pathlib import Path
import sys
import joblib
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.metrics import ConfusionMatrixDisplay, PrecisionRecallDisplay

from src.predictive_maintenance.data.load import get_feature_and_target_columns, load_config
from src.predictive_maintenance.training.train import compute_metrics


def evaluate_and_gate() -> None:
    config = load_config()
    artifact_path = Path(config["model"]["artifact_path"])
    metadata_path = Path(config["model"]["metadata_path"])
    test_path = Path(config["data"]["processed_dir"]) / "test.csv"

    if not artifact_path.exists() or not metadata_path.exists():
        raise FileNotFoundError("Model artifact or metadata missing. Run training first.")
    if not test_path.exists():
        raise FileNotFoundError("Held-out test split missing. Run training first.")

    pipeline = joblib.load(artifact_path)
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    test_df = pd.read_csv(test_path)

    feature_cols, target_col = get_feature_and_target_columns(config)
    X_test = test_df[feature_cols]
    y_test = test_df[target_col].astype(int)

    decision_threshold = metadata["thresholds"]["decision"]
    test_probs = pipeline.predict_proba(X_test)[:, 1]
    test_metrics = compute_metrics(y_test, test_probs, threshold=decision_threshold)

    # Save diagnostic plots
    figures_dir = Path("reports/figures")
    figures_dir.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 2, figsize=(12, 5))
    ConfusionMatrixDisplay.from_predictions(
        y_test,
        (test_probs >= decision_threshold).astype(int),
        display_labels=["No Failure (0)", "Failure (1)"],
        cmap="Blues",
        ax=axes[0],
    )
    axes[0].set_title(f"Test Confusion Matrix (Threshold = {decision_threshold})")

    PrecisionRecallDisplay.from_predictions(y_test, test_probs, ax=axes[1])
    axes[1].set_title("Test Precision-Recall Curve")
    plt.tight_layout()
    plt.savefig(figures_dir / "05_test_evaluation_curves.png", dpi=150)
    plt.close()

    # Update metadata with final held-out test metrics
    metadata["test_metrics"] = test_metrics
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    # Write final evaluation report
    eval_report = f"""# Final Held-Out Test Evaluation Report

- **Model:** `{metadata['model_name']}` (v{metadata['model_version']})
- **Decision Threshold:** `{decision_threshold}`
- **Test Set Size:** `{len(X_test)}` records ({int(y_test.sum())} failures)

## Held-Out Test Metrics
| Metric | Value |
| :--- | :--- |
| **Precision** | `{test_metrics['precision']}` |
| **Recall** | `{test_metrics['recall']}` |
| **F1-Score** | `{test_metrics['f1']}` |
| **ROC-AUC** | `{test_metrics['roc_auc']}` |
| **PR-AUC (Average Precision)** | `{test_metrics['pr_auc']}` |
| **True Positives (TP)** | `{test_metrics['tp']}` |
| **False Positives (FP)** | `{test_metrics['fp']}` |
| **True Negatives (TN)** | `{test_metrics['tn']}` |
| **False Negatives (FN)** | `{test_metrics['fn']}` |

## Known Limitations
1. **Synthetic Benchmark Data:** AI4I 2020 simulates industrial milling equipment; thresholds and probabilities do not represent certified real-world safety limits.
2. **Static Snapshot Classification:** Predicts immediate failure state rather than Remaining Useful Life (RUL) over sequential time-series windows.
"""
    Path("reports/model_evaluation.md").write_text(eval_report, encoding="utf-8")

    print("=" * 60)
    print("FINAL HELD-OUT TEST EVALUATION & QUALITY GATE")
    print("=" * 60)
    for k, v in test_metrics.items():
        print(f"  {k}: {v}")

    # Enforce deterministic quality gate
    gate = config["quality_gate"]
    failures = []
    if test_metrics["f1"] < gate["min_f1"]:
        failures.append(f"F1 {test_metrics['f1']} < min_f1 {gate['min_f1']}")
    if test_metrics["pr_auc"] < gate["min_pr_auc"]:
        failures.append(f"PR-AUC {test_metrics['pr_auc']} < min_pr_auc {gate['min_pr_auc']}")
    if test_metrics["recall"] < gate["min_recall"]:
        failures.append(f"Recall {test_metrics['recall']} < min_recall {gate['min_recall']}")

    if failures:
        print("\n[QUALITY GATE FAILED]")
        for msg in failures:
            print(f"  - {msg}")
        sys.exit(1)

    print("\n[QUALITY GATE PASSED] All metrics meet or exceed configured thresholds.")


if __name__ == "__main__":
    evaluate_and_gate()