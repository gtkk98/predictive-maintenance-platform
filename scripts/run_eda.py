from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

RAW_DATA_PATH = Path("data/raw/ai4i2020.csv")
FIGURES_DIR = Path("reports/figures")

NUM_FEATURES = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]


def run_eda() -> None:
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(RAW_DATA_PATH)
    sns.set_theme(style="whitegrid")

    # 1. Class distribution plot
    fig, ax = plt.subplots(figsize=(6, 4))
    counts = df["Machine failure"].value_counts()
    bars = ax.bar(["No Failure (0)", "Failure (1)"], counts.values, color=["#2b5c8f", "#d9534f"])
    ax.set_title("Machine Failure Class Distribution (AI4I 2020)")
    ax.set_ylabel("Number of Records")
    for bar in bars:
        height = bar.get_height()
        ax.annotate(
            f"{height} ({height / len(df) * 100:.2f}%)",
            xy=(bar.get_x() + bar.get_width() / 2, height),
            xytext=(0, 3),
            textcoords="offset points",
            ha="center",
            fontsize=10,
        )
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "01_class_distribution.png", dpi=150)
    plt.close()

    # 2. Sensor distributions by failure status
    fig, axes = plt.subplots(2, 3, figsize=(15, 8))
    axes = axes.flatten()
    for idx, col in enumerate(NUM_FEATURES):
        sns.boxplot(
            data=df,
            x="Machine failure",
            y=col,
            hue="Machine failure",
            palette=["#2b5c8f", "#d9534f"],
            legend=False,
            ax=axes[idx],
        )
        axes[idx].set_title(f"{col} by Failure Status")
        axes[idx].set_xlabel("Machine Failure (0 = Normal, 1 = Failure)")

    # Product Type failure rate in the 6th subplot
    type_rates = df.groupby("Type")["Machine failure"].mean() * 100
    sns.barplot(x=type_rates.index, y=type_rates.values, ax=axes[5], color="#4a7c59")
    axes[5].set_title("Failure Rate (%) by Product Quality Type")
    axes[5].set_ylabel("Failure Rate (%)")
    axes[5].set_xlabel("Product Type (L=Low, M=Medium, H=High)")

    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "02_feature_distributions_by_target.png", dpi=150)
    plt.close()

    # 3. Correlation heatmap
    corr_cols = NUM_FEATURES + ["Machine failure"]
    corr = df[corr_cols].corr()
    fig, ax = plt.subplots(figsize=(8, 6))
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", center=0, ax=ax)
    ax.set_title("Correlation Matrix: Sensor Features & Machine Failure")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "03_correlation_heatmap.png", dpi=150)
    plt.close()

    # 4. Physics / domain interaction: Torque vs Rotational Speed
    fig, ax = plt.subplots(figsize=(8, 6))
    normal = df[df["Machine failure"] == 0]
    failed = df[df["Machine failure"] == 1]
    ax.scatter(
        normal["Rotational speed [rpm]"],
        normal["Torque [Nm]"],
        alpha=0.25,
        s=12,
        label="No Failure (0)",
        color="#2b5c8f",
    )
    ax.scatter(
        failed["Rotational speed [rpm]"],
        failed["Torque [Nm]"],
        alpha=0.85,
        s=25,
        label="Failure (1)",
        color="#d9534f",
    )
    ax.set_title("Torque vs. Rotational Speed by Machine Failure")
    ax.set_xlabel("Rotational speed [rpm]")
    ax.set_ylabel("Torque [Nm]")
    ax.legend()
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "04_torque_vs_speed.png", dpi=150)
    plt.close()

    # Print statistical group comparison
    print("=" * 60)
    print("EDA GROUP SUMMARY: MEAN (STD) BY MACHINE FAILURE")
    print("=" * 60)
    grouped = df.groupby("Machine failure")[NUM_FEATURES].agg(["mean", "median", "std"])
    print(grouped.round(2).to_string())
    print("\nFailure Rate by Product Type (%):")
    print(type_rates.round(2).to_string())
    print(f"\nSaved 4 figures to {FIGURES_DIR}/")


if __name__ == "__main__":
    run_eda()