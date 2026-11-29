from pathlib import Path
import pandas as pd

RAW_DATA_PATH = Path("data/raw/ai4i2020.csv")

EXPECTED_COLUMNS = [
    "UDI",
    "Product ID",
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
    "Machine failure",
    "TWF",
    "HDF",
    "PWF",
    "OSF",
    "RNF",
]

FAILURE_MODES = [
    "TWF", 
    "HDF", 
    "PWF", 
    "OSF", 
    "RNF"
]

def inspect_dataset(path: Path = RAW_DATA_PATH) -> None:
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found at {path}. Run scripts/download_data.py first.")

    df = pd.read_csv(path)
    print("=" * 60)
    print("AI4I 2020 DATASET INITIAL QUALITY & LEAKAGE REPORT")
    print("=" * 60)
    print(f"Shape: {df.shape[0]} rows x {df.shape[1]} columns")

    missing_cols = set(EXPECTED_COLUMNS) - set(df.columns)
    assert not missing_cols, f"Missing expected columns: {missing_cols}"

    print("\n--- Data Types & Null Counts ---")
    summary = pd.DataFrame({
        "dtype": df.dtypes,
        "nulls": df.isnull().sum(),
        "unique": df.nunique(),
    })
    print(summary)

    print(f"\nDuplicate rows: {df.duplicated().sum()}")
    print(f"Product Type counts:\n{df['Type'].value_counts().to_dict()}")

    target_counts = df["Machine failure"].value_counts()
    failure_rate = df["Machine failure"].mean() * 100
    print("\n--- Target Distribution (Machine failure) ---")
    print(f"0 (No Failure): {target_counts.get(0, 0)}")
    print(f"1 (Failure):    {target_counts.get(1, 0)}")
    print(f"Failure Rate:   {failure_rate:.2f}%")

    print("\n--- Failure Mode Breakdown (LEAKAGE COLUMNS - DO NOT USE AS FEATURES) ---")
    for mode in FAILURE_MODES:
        print(f"  {mode}: {df[mode].sum()} occurrences")

    print("\n--- Numerical Feature Summary ---")
    num_cols = [
        "Air temperature [K]",
        "Process temperature [K]",
        "Rotational speed [rpm]",
        "Torque [Nm]",
        "Tool wear [min]",
    ]
    print(df[num_cols].describe().round(2).to_string())


if __name__ == "__main__":
    inspect_dataset()