"""
Technical Quality Analyzer using OpenCV
Calculates deterministic technical metrics (sharpness, blur, brightness, exposure, contrast).
"""

import cv2
import numpy as np
from typing import List, Dict, Any


class TechnicalAnalyzer:
    """Analyzes visual frame technical quality deterministically using OpenCV."""

    @staticmethod
    def analyze_frame(image_path: str) -> Dict[str, float]:
        """
        Calculates sharpness, blur, brightness, exposure, and contrast for a single image.
        Returns normalized 0.0 - 100.0 metrics.
        """
        img = cv2.imread(image_path)
        if img is None:
            raise ValueError(f"Could not read image file at {image_path}")

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        h, w = gray.shape

        # 1. Sharpness (Laplacian Variance)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        # Non-linear mapping: 0 -> 0, 150 -> 65, 400 -> 90, 800+ -> 100
        sharpness_score = float(np.clip((laplacian_var / (laplacian_var + 120.0)) * 100.0 * 1.3, 0.0, 100.0))
        blur_score = float(np.clip(100.0 - sharpness_score, 0.0, 100.0))

        # 2. Brightness (Mean Luminance, ideal ~128)
        mean_lum = float(gray.mean())
        # Distance from ideal brightness of 128
        dist_from_ideal = abs(mean_lum - 128.0)
        brightness_score = float(np.clip(100.0 - (dist_from_ideal / 128.0) * 80.0, 0.0, 100.0))

        # 3. Exposure (Under/Over-exposure clipping detection)
        total_pixels = h * w
        shadow_clipped = np.sum(gray < 15) / total_pixels
        highlight_clipped = np.sum(gray > 240) / total_pixels
        total_clipping = shadow_clipped + highlight_clipped

        # Penalty for clipped extremes (>10% clipping reduces score significantly)
        exposure_score = float(np.clip(100.0 - (total_clipping * 300.0), 0.0, 100.0))

        # 4. Contrast (RMS Contrast / Standard Deviation, ideal ~55-75)
        std_lum = float(gray.std())
        contrast_score = float(np.clip((std_lum / 64.0) * 100.0, 0.0, 100.0))

        # 5. Composite Technical Score (35% Sharpness, 25% Brightness, 25% Exposure, 15% Contrast)
        technical_score = float(
            sharpness_score * 0.35 +
            brightness_score * 0.25 +
            exposure_score * 0.25 +
            contrast_score * 0.15
        )

        return {
            "sharpness": round(sharpness_score, 2),
            "blur_score": round(blur_score, 2),
            "brightness": round(brightness_score, 2),
            "exposure_score": round(exposure_score, 2),
            "contrast": round(contrast_score, 2),
            "technical_score": round(technical_score, 2),
            "raw_laplacian": round(laplacian_var, 2),
            "raw_mean_luminance": round(mean_lum, 2),
        }

    @classmethod
    def analyze_clip_frames(cls, frame_paths: List[str]) -> Dict[str, Any]:
        """
        Analyzes all representative frames of a clip and returns aggregated metrics.
        """
        if not frame_paths:
            raise ValueError("No frames provided for technical analysis")

        frame_metrics = []
        for fp in frame_paths:
            metrics = cls.analyze_frame(fp)
            frame_metrics.append(metrics)

        # Calculate averages across representative frames
        avg_sharpness = float(np.mean([m["sharpness"] for m in frame_metrics]))
        avg_blur = float(np.mean([m["blur_score"] for m in frame_metrics]))
        avg_brightness = float(np.mean([m["brightness"] for m in frame_metrics]))
        avg_exposure = float(np.mean([m["exposure_score"] for m in frame_metrics]))
        avg_contrast = float(np.mean([m["contrast"] for m in frame_metrics]))
        avg_technical = float(np.mean([m["technical_score"] for m in frame_metrics]))

        return {
            "sharpness": round(avg_sharpness, 2),
            "blur_score": round(avg_blur, 2),
            "brightness": round(avg_brightness, 2),
            "exposure_score": round(avg_exposure, 2),
            "contrast": round(avg_contrast, 2),
            "technical_score": round(avg_technical, 2),
            "frame_count": len(frame_paths),
            "per_frame": frame_metrics,
        }
