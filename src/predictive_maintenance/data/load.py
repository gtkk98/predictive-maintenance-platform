from pathlib import Path
from typing import Tuple
import pandas as pd
from sklearn.model_selection import train_test_split
import yaml

def load_config(config_path: Path = Path("configs/model_config.yaml")) -> dict:
    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)

def load_raw_data(path: Path = Path("data/raw/ai4i2020.csv")) -> pd.DataFrame:
    if not path.exists():
        raise FileNotFoundError(f"Raw dataset not found at {path}")
    return pd.read_csv(path)

def get_feature_and_target_columns(config: dict) -> Tuple[list[str], str]:
    feature_cols = config["data"]["categorical_features"] + config["data"]["numerical_features"]
    target_col = config["data"]["target_column"]
    return feature_cols, target_col

def create_data_splits(
    df: pd.DataFrame, config: dict
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.Series, pd.Series, pd.Series]:
    """Create stratified train, validation, and held-out test splits before any fitting."""
    feature_cols, target_col = get_feature_and_target_columns(config)
    random_state = config["project"]["random_state"]
    test_size = config["data"]["test_size"]
    val_size = config["data"]["val_size"]

    X = df[feature_cols].copy()
    y = df[target_col].astype(int).copy()

    # Hold out final test set
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y, test_size=test_size, stratify=y, random_state=random_state
    )

    # Split remaining data into train and validation sets
    relative_val_size = val_size / (1.0 - test_size)
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp, test_size=relative_val_size, stratify=y_temp, random_state=random_state
    )

    return X_train, X_val, X_test, y_train, y_val, y_test