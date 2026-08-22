import torch

print("==================================================")
print("  PYTORCH CUDA HARDWARE VERIFICATION")
print("==================================================")
print(f"PyTorch Version: {torch.__version__}")
print(f"CUDA Available:  {torch.cuda.is_available()}")

if torch.cuda.is_available():
    print(f"Device Name:     {torch.cuda.get_device_name(0)}")
    print(f"Device Count:    {torch.cuda.device_count()}")
    total_mem_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
    print(f"Total VRAM:      {total_mem_gb:.2f} GB")
    
    # Run test tensor operation on GPU
    x = torch.randn(2000, 2000, device="cuda")
    y = torch.matmul(x, x)
    print(f"GPU MatMul Test: {y.shape} -> SUCCESSFUL ON CUDA!")
else:
    print("CUDA is NOT available.")
print("==================================================")
