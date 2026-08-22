"""
Kaladhar AI ContentFlow - Local AI Setup & Model Download System
Detects GPU, verifies CUDA, installs required dependencies, downloads local models,
and executes end-to-end inference verification.
"""

import os
import sys
import json
import time
import subprocess
from typing import Dict, Any

try:
    from server.python.model_registry import AI_MODELS, MODELS_ROOT, get_gpu_info
except ImportError:
    from model_registry import AI_MODELS, MODELS_ROOT, get_gpu_info


def run_cmd(cmd: list) -> Tuple_output:
    res = subprocess.run(cmd, capture_output=True, text=True)
    return res.returncode == 0, res.stdout, res.stderr


def verify_cuda_environment() -> Dict[str, Any]:
    print("\n[1/5] Checking Hardware & CUDA Environment...")
    import torch
    
    cuda_available = torch.cuda.is_available()
    gpu_name = torch.cuda.get_device_name(0) if cuda_available else "None"
    vram_gb = (torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)) if cuda_available else 0.0
    
    print(f"      PyTorch Version: {torch.__version__}")
    print(f"      CUDA Available:  {cuda_available}")
    print(f"      GPU Detected:    {gpu_name}")
    print(f"      VRAM Available:  {vram_gb:.2f} GB")

    return {
        "pytorchVersion": torch.__version__,
        "cudaAvailable": cuda_available,
        "gpuName": gpu_name,
        "vramGb": round(vram_gb, 2),
    }


def verify_dependencies() -> bool:
    print("\n[2/5] Verifying AI Runtime Dependencies...")
    required = ["transformers", "easyocr", "cv2", "PIL", "scipy", "einops", "timm", "accelerate"]
    missing = []
    
    for req in required:
        try:
            if req == "cv2":
                __import__("cv2")
            elif req == "PIL":
                __import__("PIL")
            else:
                __import__(req)
            print(f"      ✓ {req}: Installed")
        except ImportError:
            print(f"      ✗ {req}: Missing")
            missing.append(req)

    if missing:
        print(f"      Installing missing packages: {', '.join(missing)}...")
        subprocess.run([sys.executable, "-m", "pip", "install"] + missing, check=True)
        print("      All dependencies installed successfully.")

    return True


def download_florence2() -> bool:
    print("\n[3/5] Checking & Downloading Microsoft Florence-2 Base...")
    florence_cfg = AI_MODELS["vision"]
    target_dir = florence_cfg["localPath"]
    os.makedirs(target_dir, exist_ok=True)

    required_files = ["config.json", "pytorch_model.bin", "tokenizer.json"]
    has_files = all(os.path.exists(os.path.join(target_dir, f)) for f in required_files)

    if has_files:
        print(f"      ✓ Florence-2 already downloaded at: {target_dir}")
        return True

    print(f"      Downloading model '{florence_cfg['repo']}' to: {target_dir}...")
    try:
        from huggingface_hub import snapshot_download
        snapshot_download(
            repo_id=florence_cfg["repo"],
            local_dir=target_dir,
            local_dir_use_symlinks=False,
            ignore_patterns=["*.msgpack", "*.h5"]
        )
        print("      ✓ Florence-2 download complete.")
        return True
    except Exception as e:
        print(f"      Direct download via AutoModel fallback: {e}")
        try:
            from transformers import AutoProcessor, AutoModelForCausalLM
            model = AutoModelForCausalLM.from_pretrained(florence_cfg["repo"], trust_remote_code=True)
            model.save_pretrained(target_dir)
            processor = AutoProcessor.from_pretrained(florence_cfg["repo"], trust_remote_code=True)
            processor.save_pretrained(target_dir)
            print("      ✓ Florence-2 saved successfully.")
            return True
        except Exception as e2:
            print(f"      ✗ Florence-2 download failed: {e2}")
            return False


def test_florence2_inference() -> Dict[str, Any]:
    print("\n[4/5] Testing Florence-2 GPU Semantic Inference...")
    from server.python.vision_analyzer import FlorenceVisionAnalyzer
    from PIL import Image, ImageDraw

    # Create synthetic test frame with simulated product
    test_img_path = os.path.join(MODELS_ROOT, "test_saree_frame.jpg")
    img = Image.new("RGB", (1080, 1920), color=(15, 23, 42))
    draw = ImageDraw.Draw(img)
    # Draw central gold saree pattern
    draw.rectangle([200, 400, 880, 1500], fill=(212, 175, 55), outline=(255, 215, 0), width=4)
    img.save(test_img_path)

    start_t = time.time()
    try:
        analyzer = FlorenceVisionAnalyzer()
        if not analyzer.is_available():
            raise RuntimeError("Florence-2 analyzer failed to initialize")

        result = analyzer.analyze_clip([test_img_path], {
            "productName": "Banarasi Silk Saree",
            "category": "Silk Saree"
        })
        elapsed = round(time.time() - start_t, 2)
        print(f"      ✓ Inference Succeeded in {elapsed}s on {result.get('inference_device')}")
        print(f"      Product Prominence Score: {result.get('product_prominence_score')}/100")
        print(f"      Detected Bounding Box: {result.get('detected_bounding_box')}")
        print(f"      Shot Type: {result.get('shot_type')}")
        if os.path.exists(test_img_path):
            os.remove(test_img_path)
        return {"success": True, "timeSec": elapsed, "result": result}
    except Exception as e:
        print(f"      ✗ Florence-2 test failed: {e}")
        if os.path.exists(test_img_path):
            os.remove(test_img_path)
        return {"success": False, "error": str(e)}


def test_easyocr() -> bool:
    print("\n[5/5] Verifying EasyOCR Local Engine...")
    import easyocr
    try:
        reader = easyocr.Reader(['en'], gpu=True, verbose=False)
        print(f"      ✓ EasyOCR initialized successfully on {'GPU (CUDA)' if reader.device == 'cuda' else 'CPU'}.")
        return True
    except Exception as e:
        print(f"      ✗ EasyOCR initialization warning: {e}")
        return False


def main():
    print("==================================================")
    print("  KALADHAR AI CONTENTFLOW — LOCAL AI SETUP")
    print("==================================================")

    cuda_info = verify_cuda_environment()
    verify_dependencies()
    florence_ok = download_florence2()
    
    inference_result = {}
    if florence_ok:
        inference_result = test_florence2_inference()

    easyocr_ok = test_easyocr()

    print("\n==================================================")
    print("  AI SETUP SUMMARY")
    print("==================================================")
    print(f"  CUDA Active:      {cuda_info['cudaAvailable']}")
    print(f"  GPU:              {cuda_info['gpuName']} ({cuda_info['vramGb']} GB)")
    print(f"  Florence-2 VLM:   {'READY (GPU)' if inference_result.get('success') else 'PENDING'}")
    print(f"  EasyOCR:          {'READY' if easyocr_ok else 'FAILED'}")
    print("==================================================\n")


if __name__ == "__main__":
    main()
