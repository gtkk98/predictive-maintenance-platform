# Model Comparison & Validation Report

- **Selected Model:** `RandomForest (Balanced)`
- **Validation Optimal Threshold:** `0.5`
- **Class Imbalance Weight (`scale_pos_weight`):** `28.56`

## Validation Results (Threshold = 0.50)

| model                           |   precision |   recall |     f1 |   roc_auc |   pr_auc |   tp |   fp |   fn |
|:--------------------------------|------------:|---------:|-------:|----------:|---------:|-----:|-----:|-----:|
| DummyClassifier (Most Frequent) |      0      |   0      | 0      |    0.5    |   0.034  |    0 |    0 |   68 |
| LogisticRegression (Balanced)   |      0.1538 |   0.8235 | 0.2593 |    0.9208 |   0.4346 |   56 |  308 |   12 |
| RandomForest (Balanced)         |      0.7941 |   0.7941 | 0.7941 |    0.9783 |   0.8459 |   54 |   14 |   14 |
| XGBoost                         |      0.7571 |   0.7794 | 0.7681 |    0.9752 |   0.8427 |   53 |   17 |   15 |

## Trade-off Analysis
- **False Negatives (FN):** Missed machine failures risk unplanned downtime and equipment damage.
- **False Positives (FP):** Unnecessary maintenance inspections incur technician labor cost but are substantially cheaper than catastrophic failure.
- Tuning the probability threshold on the validation split to `0.5` balances precision (`0.7941`) and recall (`0.7941`) for an F1-score of `0.7941`.