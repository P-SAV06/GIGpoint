import sys
import os

print(f"Python: {sys.executable}")
print(f"Version: {sys.version}")

try:
    import torch
    print(f"PyTorch: {torch.__version__}")
    cuda_avail = torch.cuda.is_available()
    print(f"CUDA Available: {cuda_avail}")
    if cuda_avail:
        print(f"Device: {torch.cuda.get_device_name(0)}")
        print(f"VRAM: {torch.cuda.get_device_properties(0).total_memory / (1024**3):.2f} GB")
except ImportError as e:
    print(f"PyTorch: NOT INSTALLED ({e})")

try:
    import cv2
    print(f"OpenCV: {cv2.__version__}")
except ImportError as e:
    print(f"OpenCV: NOT INSTALLED ({e})")

try:
    import PIL
    print(f"Pillow: {PIL.__version__}")
except ImportError as e:
    print(f"Pillow: NOT INSTALLED ({e})")
