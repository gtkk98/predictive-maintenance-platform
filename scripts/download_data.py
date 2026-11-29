from datetime import datetime, timezone
from pathlib import Path

import urllib.request

UCI_URL = "https://archive.ics.uci.edu/ml/machine-learning-databases/00601/ai4i2020.csv"
RAW_DIR = Path("data/raw")
OUTPUT_FILE = RAW_DIR / "ai4i2020.csv"
METADATA_FILE = RAW_DIR / "DATASET_INFO.md"

def download_dataset() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if OUTPUT_FILE.exists():
        print(f"Dataset already exists at {OUTPUT_FILE}")
        return

        print(f"Downloading AI4I 2020 dataset from {UCI_URL}...")
    urllib.request.urlretrieve(UCI_URL, OUTPUT_FILE)
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    metadata = f"""# Dataset Card: AI4I 2020 Predictive Maintenance Dataset
- **Source URL:** {UCI_URL}
- **Repository:** UCI Machine Learning Repository (ID: 601)
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Downloaded At:** {timestamp}
- **Local Path:** `{OUTPUT_FILE}`
"""
    METADATA_FILE.write_text(metadata, encoding="utf-8")
    print(f"Saved dataset to {OUTPUT_FILE} and metadata to {METADATA_FILE}")


if __name__ == "__main__":
    download_dataset()