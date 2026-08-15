import os
import urllib.request
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split

from src.config import (
    DATASET_URL, RAW_DATA_FILE, PROCESSED_DATA_DIR, TRAIN_DATA_FILE, VAL_DATA_FILE, TEST_DATA_FILE,
    TARGET_COL, LEAKAGE_COL, RAW_POLLUTANT_FEATURES, CLASS_MAPPING,
    CLASS_NAMES, FIGURES_DIR, RANDOM_SEED
)

def download_dataset(force: bool = False) -> pd.DataFrame:
    """Download dataset programmatically into data/raw/city_day.csv."""
    if not RAW_DATA_FILE.exists() or force:
        print(f"Downloading raw dataset from: {DATASET_URL}")
        req = urllib.request.Request(DATASET_URL, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req) as response:
            content = response.read()
            with open(RAW_DATA_FILE, "wb") as f:
                f.write(content)
        print(f"Saved raw dataset to: {RAW_DATA_FILE}")
    else:
        print(f"Raw dataset already exists at: {RAW_DATA_FILE}")
    
    df = pd.read_csv(RAW_DATA_FILE)
    return df

def clean_and_prepare_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean dataset and enforce leakage safety.
    - Remove rows with missing target.
    - Remove or correct impossible negative pollutant readings.
    - Map target AQI_Bucket to ordinal integers.
    - Drop continuous AQI column to prevent target leakage.
    """
    print(f"Initial raw shape: {df.shape}")
    
    # 1. Clean Target
    df_clean = df.dropna(subset=[TARGET_COL]).copy()
    print(f"Shape after dropping missing target '{TARGET_COL}': {df_clean.shape}")
    
    # Map Target to Ordinal Int
    df_clean[TARGET_COL] = df_clean[TARGET_COL].map(CLASS_MAPPING)
    
    # 2. Prevent Target Leakage by dropping continuous AQI numeric column
    if LEAKAGE_COL in df_clean.columns:
        print(f"LEAKAGE PREVENTION: Dropping numeric column '{LEAKAGE_COL}' from features.")
        df_clean = df_clean.drop(columns=[LEAKAGE_COL])
        
    # 3. Clean Pollutant Values (replace negative readings with NaN)
    for col in RAW_POLLUTANT_FEATURES:
        if col in df_clean.columns:
            neg_mask = df_clean[col] < 0
            if neg_mask.sum() > 0:
                print(f"Cleaning {neg_mask.sum()} negative values in column '{col}'")
                df_clean.loc[neg_mask, col] = np.nan

    return df_clean

def generate_eda_plots(df: pd.DataFrame) -> None:
    """Generate and save EDA plots to results/figures/."""
    sns.set_theme(style="whitegrid")
    
    # 1. Target Class Distribution Plot
    plt.figure(figsize=(9, 5))
    counts = df[TARGET_COL].value_counts().sort_index()
    labels = [CLASS_NAMES[i] for i in counts.index]
    colors = ["#00E400", "#9CFF9C", "#FFFF00", "#FF7E00", "#FF0000", "#7E0023"]
    
    bars = plt.bar(labels, counts.values, color=colors[:len(labels)], edgecolor="black", alpha=0.85)
    plt.title("Air Quality Risk Category Distribution (CPCB India Standard)", fontsize=14, fontweight="bold", pad=12)
    plt.xlabel("AQI Risk Category", fontsize=12)
    plt.ylabel("Number of Observations", fontsize=12)
    
    for bar in bars:
        height = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., height + 100,
                 f"{int(height)}", ha='center', va='bottom', fontsize=10, fontweight="bold")
                 
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "target_distribution.png", dpi=300)
    plt.close()
    
    # 2. Pollutant Correlation Heatmap
    plt.figure(figsize=(11, 8))
    corr_cols = [col for col in RAW_POLLUTANT_FEATURES if col in df.columns] + [TARGET_COL]
    corr_matrix = df[corr_cols].corr()
    
    sns.heatmap(corr_matrix, annot=True, fmt=".2f", cmap="YlOrRd", linewidths=0.5, cbar_kws={"label": "Pearson Correlation"})
    plt.title("Pollutant & Target Class Correlation Heatmap", fontsize=14, fontweight="bold", pad=12)
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "correlation_heatmap.png", dpi=300)
    plt.close()

    # 3. Feature Distribution Boxplots
    plt.figure(figsize=(14, 6))
    pollutants = [col for col in ["PM2.5", "PM10", "NO2", "SO2", "CO", "O3"] if col in df.columns]
    df_melted = df[pollutants].melt(var_name="Pollutant", value_name="Concentration")
    
    sns.boxplot(x="Pollutant", y="Concentration", data=df_melted, hue="Pollutant", legend=False, palette="Set2")
    plt.yscale("log")
    plt.title("Key Air Pollutant Concentration Distributions (Log Scale)", fontsize=14, fontweight="bold", pad=12)
    plt.ylabel("Concentration (log scale)", fontsize=12)
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "feature_boxplots.png", dpi=300)
    plt.close()
    print(f"Saved EDA figures to: {FIGURES_DIR}")

def split_and_save_data(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """
    Perform leakage-safe Train/Validation/Test split (70/15/15).
    Stratified on target class distribution.
    Save splits to data/processed/.
    """
    train_val, test_df = train_test_split(
        df, test_size=0.15, random_state=RANDOM_SEED, stratify=df[TARGET_COL]
    )
    
    val_size_adjusted = 0.15 / (1.0 - 0.15)  # ~0.1765 to get 15% of total
    train_df, val_df = train_test_split(
        train_val, test_size=val_size_adjusted, random_state=RANDOM_SEED, stratify=train_val[TARGET_COL]
    )
    
    print(f"Data Split Summary:")
    print(f"  Train set:      {train_df.shape[0]} rows ({train_df.shape[0]/len(df)*100:.1f}%)")
    print(f"  Validation set: {val_df.shape[0]} rows ({val_df.shape[0]/len(df)*100:.1f}%)")
    print(f"  Test set:       {test_df.shape[0]} rows ({test_df.shape[0]/len(df)*100:.1f}%)")
    
    train_df.to_csv(TRAIN_DATA_FILE, index=False)
    val_df.to_csv(VAL_DATA_FILE, index=False)
    test_df.to_csv(TEST_DATA_FILE, index=False)
    print(f"Saved processed data splits to: {PROCESSED_DATA_DIR}")
    
    return train_df, val_df, test_df

def run_data_pipeline():
    """Execute complete data wrangling and split workflow."""
    df_raw = download_dataset()
    df_clean = clean_and_prepare_data(df_raw)
    generate_eda_plots(df_clean)
    train_df, val_df, test_df = split_and_save_data(df_clean)
    return train_df, val_df, test_df

if __name__ == "__main__":
    run_data_pipeline()
