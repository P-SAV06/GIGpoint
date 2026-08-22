import os
import sys
import json
import time
import torch
from PIL import Image

sys.path.append(os.path.abspath("."))
from server.python.vision_analyzer import FlorenceVisionAnalyzer

img_path = r"storage\products\0558c6aa-8d22-44a8-8619-1c70ae222584\images\db_img_1.jpg"
if not os.path.exists(img_path):
    # fallback to another frame
    img_path = r"26acca19-5fe4-4e8c-8b25-537fcc021f12\frame_001.jpg"

print(f"Testing Florence-2 on real product media: {img_path}")
analyzer = FlorenceVisionAnalyzer()

product_info = {
    "productName": "Kanchipuram Pure Zari Silk Saree",
    "category": "Silk Saree",
    "price": 14999,
    "offer": "Flat 20% Off"
}

t0 = time.time()
result = analyzer.analyze_clip([img_path], product_info)
t1 = time.time()

print(f"\nAnalysis completed in {round(t1 - t0, 2)}s on {result.get('inference_device')}")
print(json.dumps(result, indent=2))
