# Exploratory Data Analysis (EDA) Findings

## 1. Class Imbalance
- Out of 10,000 records, **9,661 (96.61%)** are normal operations and **339 (3.39%)** are failures.
- **Implication:** Accuracy is misleading (a naive model predicting "no failure" achieves 96.61% accuracy). Evaluation must focus on **PR-AUC, Recall, Precision, and F1-score**, and training should account for class imbalance (e.g., `scale_pos_weight` or `class_weight="balanced"`).

## 2. Sensor & Operating Feature Patterns
- **Torque & Rotational Speed:** Failures cluster heavily at extreme ends of the torque-speed curve—specifically high torque at lower rotational speeds (overstrain/power boundary) and very high rotational speeds with low torque.
- **Tool Wear:** Failed machines exhibit notably higher median tool wear compared to normal machines, aligning with tool wear failure (`TWF`) and overstrain (`OSF`) mechanics.
- **Temperature:** `Air temperature [K]` and `Process temperature [K]` are strongly correlated with each other ($r \approx 0.88$). Their difference (`Process temperature - Air temperature`) is physically relevant to heat dissipation failures (`HDF`).
- **Product Quality Type:** Low-quality (`L`) variants have the highest failure rate, followed by Medium (`M`) and High (`H`).

## 3. Domain-Motivated Feature Candidates (Inference-Safe)
All candidate engineered features can be computed purely from inference-time inputs without target leakage:
1. `temp_diff_K`: `Process temperature [K] - Air temperature [K]` (captures thermal dissipation margin).
2. `mechanical_power_W`: `Torque [Nm] * Rotational speed [rpm] * (2 * pi / 60)` (captures mechanical power output in Watts, directly tied to power failure boundaries).
3. `wear_torque_product`: `Tool wear [min] * Torque [Nm]` (captures cumulative mechanical overstrain).

*(Note: Observed relationships reflect statistical patterns in the synthetic AI4I 2020 dataset and do not prove physical causation on real industrial equipment.)*