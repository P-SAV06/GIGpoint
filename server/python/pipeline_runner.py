"""
CLI Pipeline Runner for Phase 2 AI Analysis
Invoked by backend worker to process a video clip's representative frames.
Outputs structured JSON results to stdout.
"""

import sys
import json
import os
from technical_analyzer import TechnicalAnalyzer
from vision_analyzer import VisionAnalyzer


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing input JSON argument"}))
        sys.exit(1)

    try:
        input_data = json.loads(sys.argv[1])
        frame_paths = input_data.get("framePaths", [])
        product_info = input_data.get("productInfo", {})

        if not frame_paths:
            print(json.dumps({"error": "No frame paths provided"}))
            sys.exit(1)

        # 1. Run OpenCV Technical Analysis
        tech_metrics = TechnicalAnalyzer.analyze_clip_frames(frame_paths)

        # 2. Run Local Vision Model Analysis
        vision_analyzer = VisionAnalyzer(
            model_name="kaladhar-vision-v2",
            models_dir=os.path.join(os.path.dirname(__file__), "../../.models")
        )
        vision_metrics = vision_analyzer.analyze_clip(frame_paths, product_info)

        # Combine into complete analysis packet
        output = {
            "success": True,
            "technical": tech_metrics,
            "vision": vision_metrics,
        }

        print(json.dumps(output))
        sys.exit(0)

    except Exception as err:
        error_output = {
            "success": False,
            "error": str(err),
        }
        print(json.dumps(error_output))
        sys.exit(1)


if __name__ == "__main__":
    main()
