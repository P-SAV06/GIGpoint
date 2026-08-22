import os
import sys
import json
import torch
from typing import Dict, Any, Optional

MODELS_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../models"))

AI_MODELS: Dict[str, Dict[str, Any]] = {
    "vision": {
        "id": "florence-2-base",
        "name": "Microsoft Florence-2 Base",
        "repo": "microsoft/Florence-2-base",
        "version": "1.0",
        "localPath": os.path.join(MODELS_ROOT, "florence2"),
        "license": "MIT",
        "commercialUse": True,
        "purpose": "Semantic visual understanding, product region localization (<OD>), visual attributes, dense captioning",
        "targetDevice": "cuda",
        "approxVramGb": 1.5,
        "enabled": True,
        "requiredFiles": ["config.json", "pytorch_model.bin", "tokenizer.json", "preprocessor_config.json"],
    },
    "segmentation": {
        "id": "sam2-tiny",
        "name": "Meta SAM 2.1 Hiera Tiny",
        "repo": "facebook/sam2.1-hiera-tiny",
        "version": "2.1",
        "localPath": os.path.join(MODELS_ROOT, "sam2"),
        "license": "Apache-2.0",
        "commercialUse": True,
        "purpose": "Zero-shot product boundary mask segmentation and crop assistance",
        "targetDevice": "cuda",
        "approxVramGb": 1.2,
        "enabled": False,  # Evaluated via benchmark before production integration
        "requiredFiles": ["sam2.1_hiera_tiny.pt", "config.yaml"],
    },
    "copy": {
        "id": "qwen2.5-1.5b-instruct",
        "name": "Qwen 2.5 1.5B Instruct",
        "repo": "Qwen/Qwen2.5-1.5B-Instruct",
        "version": "2.5",
        "localPath": os.path.join(MODELS_ROOT, "qwen"),
        "license": "Apache-2.0",
        "commercialUse": True,
        "purpose": "Fact-grounded creative phrasing and variation synthesis (with strict DB fact validator)",
        "targetDevice": "cuda",
        "approxVramGb": 1.4,
        "enabled": False,  # Evaluated via benchmark
        "requiredFiles": ["config.json", "model.safetensors", "tokenizer.json"],
    },
    "ocr": {
        "id": "easyocr",
        "name": "EasyOCR (CRAFT + ResNet)",
        "repo": "JaidedAI/EasyOCR",
        "version": "1.7.2",
        "localPath": os.path.expanduser("~/.EasyOCR/model"),
        "license": "Apache-2.0",
        "commercialUse": True,
        "purpose": "Local visual text recognition, price tag validation, and offer badge QA",
        "targetDevice": "cuda",
        "approxVramGb": 0.8,
        "enabled": True,
        "requiredFiles": ["craft_mlt_25k.pth", "english_g2.pth"],
    }
}


def get_model_config(category: str) -> Optional[Dict[str, Any]]:
    return AI_MODELS.get(category)


def check_model_installed(category: str) -> Dict[str, Any]:
    cfg = AI_MODELS.get(category)
    if not cfg:
        return {"installed": False, "reason": "Unknown model category"}

    path = cfg["localPath"]
    if not os.path.exists(path):
        return {
            "installed": False,
            "path": path,
            "reason": f"Directory does not exist: {path}",
            "missingFiles": cfg.get("requiredFiles", [])
        }

    existing_files = os.listdir(path)
    # Check if directory has non-empty files
    has_files = len(existing_files) > 0
    return {
        "installed": has_files,
        "path": path,
        "files": existing_files,
        "license": cfg["license"],
        "commercialUse": cfg["commercialUse"],
    }


def get_device() -> str:
    return "cuda" if torch.cuda.is_available() else "cpu"


def get_gpu_info() -> Dict[str, Any]:
    available = torch.cuda.is_available()
    info = {
        "cudaAvailable": available,
        "deviceCount": torch.cuda.device_count() if available else 0,
        "deviceName": torch.cuda.get_device_name(0) if available else "CPU",
        "totalVramMb": round(torch.cuda.get_device_properties(0).total_memory / (1024 * 1024), 1) if available else 0,
        "allocatedVramMb": round(torch.cuda.memory_allocated(0) / (1024 * 1024), 1) if available else 0,
        "reservedVramMb": round(torch.cuda.memory_reserved(0) / (1024 * 1024), 1) if available else 0,
    }
    return info


if __name__ == "__main__":
    print(json.dumps({
        "modelsRoot": MODELS_ROOT,
        "gpuInfo": get_gpu_info(),
        "models": {k: check_model_installed(k) for k in AI_MODELS}
    }, indent=2))
