import os
import subprocess
import glob

candidates = [
    "python",
    r"C:\Program Files\Python311\python.exe",
    r"C:\Program Files\Python313\python.exe",
    r"C:\Python314\python.exe",
    r"C:\Users\varma\AppData\Local\Programs\Python\Python311\python.exe",
    r"C:\Users\varma\AppData\Local\Programs\Python\Python313\python.exe",
]

# Find any conda / virtualenvs in user directory
for root in [r"C:\Users\varma", r"C:\Users\varma\AppData\Local", r"C:\ProgramData"]:
    for match in glob.glob(os.path.join(root, "*conda*", "python.exe")):
        candidates.append(match)
    for match in glob.glob(os.path.join(root, "*conda*", "envs", "*", "python.exe")):
        candidates.append(match)
    for match in glob.glob(os.path.join(root, ".virtualenvs", "*", "Scripts", "python.exe")):
        candidates.append(match)
    for match in glob.glob(os.path.join(root, "*venv*", "Scripts", "python.exe")):
        candidates.append(match)

found = []
for py in set(candidates):
    try:
        cmd = [py, "-c", "import sys, torch; print('MATCH:', sys.executable, torch.__version__, torch.cuda.is_available(), torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'NoGPU')"]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
        if "MATCH:" in res.stdout:
            found.append(res.stdout.strip())
            print(f"[FOUND] {res.stdout.strip()}")
    except Exception:
        pass

if not found:
    print("No system python found with torch directly. Searching site-packages...")
    for root in [r"C:\Python*", r"C:\Users\varma\AppData\Local\Programs\Python\*", r"C:\Program Files\Python*"]:
        for sp in glob.glob(os.path.join(root, "Lib", "site-packages", "torch")):
            print(f"Found torch directory at: {sp}")
