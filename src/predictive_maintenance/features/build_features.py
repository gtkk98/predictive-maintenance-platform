from pandas.core import missing
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

RAW_CATEGORICAL_COLS = ["Type"]
RAW_NUMERICAL_COLS = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]
ENGINEERED_NUMERICAL_COLS = [
    "temp_diff_K",
    "mechanical_power_W",
    "wear_torque_product",
]

class DomainFeatureEngineer(BaseEstimator, TransformerMixin):
    """Stateless transformer creating inference-safe physical interaction features."""

    def fit(self, X: pd.DataFrame, y=None):
        return self
    
    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        if not isinstance(X, pd.DataFrame):
            raise TypeError("DomainFeatureEngineer expects a pandas DataFrame.")

        required = set(RAW_CATEGORICAL_COLS + RAW_NUMERICAL_COLS)
        missing = required - set(X.columns)
        if missing:
            raise ValueError(f"Missing required input columns: {sorted(missing)}")

        df = X[RAW_CATEGORICAL_COLS + RAW_NUMERICAL_COLS].copy()

        # 1. Thermal dissipation difference (K)
        df["temp_diff_K"] = df["Process temperature [K]"] - df["Air temperature [K]"]

        # 2. Mechanical power in Watts: Torque (Nm) * Angular velocity (rad/s)
        df["mechanical_power_W"] = (
            df["Torque [Nm]"] * df["Rotational speed [rpm]"] * (2.0 * np.pi / 60.0)
        )

        # 3. Cumulative tool wear & torque strain index
        df["wear_torque_product"] = df["Tool wear [min]"] * df["Torque [Nm]"]

        return df


def build_preprocessor(scale_numeric: bool = True) -> Pipeline:
    """Build a reusable scikit-learn preprocessing pipeline."""
    all_num_cols = RAW_NUMERICAL_COLS + ENGINEERED_NUMERICAL_COLS

    num_steps = [("imputer", SimpleImputer(strategy="median"))]
    if scale_numeric:
        num_steps.append(("scaler", StandardScaler()))

    cat_steps = [
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(categories=[["L", "M", "H"]], handle_unknown="ignore")),
    ]

    column_transformer = ColumnTransformer(
        transformers=[
            ("num", Pipeline(num_steps), all_num_cols),
            ("cat", Pipeline(cat_steps), RAW_CATEGORICAL_COLS),
        ],
        remainder="drop",
    )

    return Pipeline(
        steps=[
            ("domain_features", DomainFeatureEngineer()),
            ("preprocessor", column_transformer),
        ]
    )


def get_transformed_feature_names(fitted_preprocessor: Pipeline) -> list[str]:
    ct: ColumnTransformer = fitted_preprocessor.named_steps["preprocessor"]
    return list(ct.get_feature_names_out())