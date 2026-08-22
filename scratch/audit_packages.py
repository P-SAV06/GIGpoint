import sys

packages = [
    'easyocr',
    'paddleocr',
    'diffusers',
    'transformers',
    'timm',
    'accelerate',
    'segment_anything_2',
    'sam2',
    'torch',
    'torchvision',
    'cv2',
    'PIL',
    'google.generativeai',
    'anthropic',
    'openai',
    'onnxruntime',
    'tensorflow'
]

print("=== Python Package Audit ===")
for p in packages:
    try:
        mod = __import__(p)
        version = getattr(mod, '__version__', 'unknown')
        print(f"{p}: INSTALLED (v{version})")
    except ImportError as e:
        print(f"{p}: NOT INSTALLED ({e})")
