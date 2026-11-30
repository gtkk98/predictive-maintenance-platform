import numpy as np
import pandas as pd
import pytest
from src.predictive_maintenance.features.build_features import (
    DomainFeatureEngineer,
    build_preprocessor,
    get_transformed_feature_names,
)


@pytest.fixture
def sample_df() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "Type": ["L", "M", "H"],
            "Air temperature [K]": [298.1, 300.0, 302.5],
            "Process temperature [K]": [308.6, 310.5, 311.0],
            "Rotational speed [rpm]": [1551, 1400, 1600],
            "Torque [Nm]": [42.8, 50.0, 35.0],
            "Tool wear [min]": [0, 120, 210],
        }
    )


def test_domain_feature_engineer_calculations(sample_df: pd.DataFrame) -> None:
    engineer = DomainFeatureEngineer()
    transformed = engineer.transform(sample_df)

    assert "temp_diff_K" in transformed.columns
    assert "mechanical_power_W" in transformed.columns
    assert "wear_torque_product" in transformed.columns

    assert np.isclose(transformed.loc[0, "temp_diff_K"], 10.5)
    expected_power = 42.8 * 1551 * (2.0 * np.pi / 60.0)
    assert np.isclose(transformed.loc[0, "mechanical_power_W"], expected_power)
    assert np.isclose(transformed.loc[1, "wear_torque_product"], 120 * 50.0)


def test_domain_feature_engineer_missing_column_raises(sample_df: pd.DataFrame) -> None:
    engineer = DomainFeatureEngineer()
    bad_df = sample_df.drop(columns=["Torque [Nm]"])
    with pytest.raises(ValueError, match="Missing required input columns"):
        engineer.transform(bad_df)


def test_preprocessor_handles_nulls_and_preserves_shape(sample_df: pd.DataFrame) -> None:
    preprocessor = build_preprocessor(scale_numeric=True)
    X_train_t = preprocessor.fit_transform(sample_df)

    # 8 numerical (5 raw + 3 engineered) + 3 one-hot categories (L, M, H) = 11 features
    assert X_train_t.shape == (3, 11)
    assert not np.isnan(X_train_t).any()

    feature_names = get_transformed_feature_names(preprocessor)
    assert len(feature_names) == 11

    # Inference row with missing numerical value
    infer_df = sample_df.iloc[[0]].copy()
    infer_df.loc[0, "Torque [Nm]"] = np.nan
    X_infer_t = preprocessor.transform(infer_df)
    assert X_infer_t.shape == (1, 11)
    assert not np.isnan(X_infer_t).any()