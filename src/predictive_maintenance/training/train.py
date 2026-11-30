from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from xgboost import XGBClassifier

from src.predictive_maintenance.data.load import create_data_splits, load_config, load_raw_data
from src.predictive_maintenance.features.build_features import (
    build_preprocessor,
    get_transformed_feature_names,
)


def compute_metrics(y_true: pd.Series, y_prob: np.ndarray, threshold: float = 0.50) -> dict[str, Any]:
    y_pred = (y_prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    return {
        "threshold": round(float(threshold), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_prob)), 4),
        "tp": int(tp),
        "fp": int(fp),
        "tn": int(tn),
        "fn": int(fn),
    }


def find_best_threshold(y_val: pd.Series, y_prob: np.ndarray) -> float:
    """Select probability threshold on validation set maximizing F1-score."""
    best_thresh = 0.50
    best_f1 = -1.0
    for thresh in np.arange(0.15, 0.86, 0.05):
        y_pred = (y_prob >= thresh).astype(int)
        score = f1_score(y_val, y_pred, zero_division=0)
        if score > best_f1:
            best_f1 = score
            best_thresh = float(thresh)
    return round(best_thresh, 2)


def build_candidate_models(config: dict, pos_weight: float) -> dict[str, Any]:
    seed = config["project"]["random_state"]
    rf_cfg = config["model"]["random_forest"]
    xgb_cfg = config["model"]["xgboost"]

    return {
        "DummyClassifier (Most Frequent)": DummyClassifier(strategy="most_frequent"),
        "LogisticRegression (Balanced)": LogisticRegression(
            class_weight="balanced", max_iter=1000, random_state=seed
        ),
        "RandomForest (Balanced)": RandomForestClassifier(
            n_estimators=rf_cfg["n_estimators"],
            max_depth=rf_cfg["max_depth"],
            min_samples_leaf=rf_cfg["min_samples_leaf"],
            class_weight=rf_cfg["class_weight"],
            random_state=seed,
            n_jobs=-1,
        ),
        "XGBoost": XGBClassifier(
            n_estimators=xgb_cfg["n_estimators"],
            max_depth=xgb_cfg["max_depth"],
            learning_rate=xgb_cfg["learning_rate"],
            subsample=xgb_cfg["subsample"],
            colsample_bytree=xgb_cfg["colsample_bytree"],
            reg_lambda=xgb_cfg["reg_lambda"],
            scale_pos_weight=pos_weight,
            eval_metric="aucpr",
            random_state=seed,
            n_jobs=-1,
        ),
    }


def train_and_select() -> None:
    config = load_config()
    df = load_raw_data(Path(config["data"]["raw_path"]))
    X_train, X_val, X_test, y_train, y_val, y_test = create_data_splits(df, config)

    # Save splits so final evaluation and CI remain strictly reproducible
    processed_dir = Path(config["data"]["processed_dir"])
    processed_dir.mkdir(parents=True, exist_ok=True)
    X_train.assign(target=y_train).to_parquet(processed_dir / "train.parquet", index=False) if False else None
    X_val.assign(**{config["data"]["target_column"]: y_val}).to_csv(processed_dir / "val.csv", index=False)
    X_test.assign(**{config["data"]["target_column"]: y_test}).to_csv(processed_dir / "test.csv", index=False)

    neg_count = int((y_train == 0).sum())
    pos_count = int((y_train == 1).sum())
    pos_weight = round(neg_count / max(pos_count, 1), 2)

    candidates = build_candidate_models(config, pos_weight=pos_weight)
    results = []
    fitted_pipelines: dict[str, Pipeline] = {}

    print("=" * 72)
    print(f"TRAINING & VALIDATION COMPARISON (Train={len(X_train)}, Val={len(X_val)}, Test={len(X_test)})")
    print(f"Training class ratio (neg/pos): {neg_count}/{pos_count} -> scale_pos_weight={pos_weight}")
    print("=" * 72)

    for name, estimator in candidates.items():
        # Tree models do not require feature scaling, linear models benefit from it
        scale_numeric = "LogisticRegression" in name
        pipeline = Pipeline(
            steps=[
                ("preprocessing", build_preprocessor(scale_numeric=scale_numeric)),
                ("classifier", estimator),
            ]
        )
        pipeline.fit(X_train, y_train)
        fitted_pipelines[name] = pipeline

        val_probs = pipeline.predict_proba(X_val)[:, 1]
        metrics = compute_metrics(y_val, val_probs, threshold=0.50)
        metrics["model"] = name
        results.append(metrics)

    results_df = pd.DataFrame(results)[
        ["model", "precision", "recall", "f1", "roc_auc", "pr_auc", "tp", "fp", "fn"]
    ]
    print("\n--- Validation Set Comparison (Default Threshold = 0.50) ---")
    print(results_df.to_string(index=False))

    # Select best candidate by Validation PR-AUC (excluding Dummy)
    non_dummy = results_df[results_df["model"] != "DummyClassifier (Most Frequent)"]
    best_model_name = non_dummy.sort_values(by=["pr_auc", "f1"], ascending=False).iloc[0]["model"]
    best_pipeline = fitted_pipelines[best_model_name]

    # Tune decision threshold on validation set ONLY
    val_probs_best = best_pipeline.predict_proba(X_val)[:, 1]
    optimal_threshold = find_best_threshold(y_val, val_probs_best)
    val_tuned_metrics = compute_metrics(y_val, val_probs_best, threshold=optimal_threshold)

    print(f"\nSelected Candidate: {best_model_name}")
    print(f"Validation Optimal Threshold: {optimal_threshold} -> Val Metrics: {val_tuned_metrics}")

    # Save pipeline artifact
    artifact_path = Path(config["model"]["artifact_path"])
    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_pipeline, artifact_path)

    feature_names = get_transformed_feature_names(best_pipeline.named_steps["preprocessing"])
    metadata = {
        "model_name": best_model_name,
        "model_version": config["project"]["version"],
        "trained_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "dataset_source": "AI4I 2020 Predictive Maintenance Dataset (UCI ID 601)",
        "raw_input_features": config["data"]["categorical_features"] + config["data"]["numerical_features"],
        "transformed_features": feature_names,
        "thresholds": {
            "decision": optimal_threshold,
            "warning": config["thresholds"]["warning"],
            "critical": config["thresholds"]["critical"],
        },
        "validation_metrics": val_tuned_metrics,
        "quality_gate": config["quality_gate"],
    }

    metadata_path = Path(config["model"]["metadata_path"])
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    # Write model comparison markdown report
    report_lines = [
        "# Model Comparison & Validation Report",
        "",
        f"- **Selected Model:** `{best_model_name}`",
        f"- **Validation Optimal Threshold:** `{optimal_threshold}`",
        f"- **Class Imbalance Weight (`scale_pos_weight`):** `{pos_weight}`",
        "",
        "## Validation Results (Threshold = 0.50)",
        "",
        results_df.to_markdown(index=False),
        "",
        "## Trade-off Analysis",
        "- **False Negatives (FN):** Missed machine failures risk unplanned downtime and equipment damage.",
        "- **False Positives (FP):** Unnecessary maintenance inspections incur technician labor cost but are substantially cheaper than catastrophic failure.",
        f"- Tuning the probability threshold on the validation split to `{optimal_threshold}` balances precision (`{val_tuned_metrics['precision']}`) and recall (`{val_tuned_metrics['recall']}`) for an F1-score of `{val_tuned_metrics['f1']}`.",
    ]
    Path("reports/model_comparison.md").write_text("\n".join(report_lines), encoding="utf-8")
    print(f"Saved model artifact to {artifact_path} and metadata to {metadata_path}")


if __name__ == "__main__":
    train_and_select()