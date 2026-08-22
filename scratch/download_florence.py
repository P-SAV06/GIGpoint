import os
import sys
import time
from huggingface_hub import snapshot_download

target_dir = os.path.abspath("./models/florence2")
os.makedirs(target_dir, exist_ok=True)

print(f"[Florence-2] Downloading microsoft/Florence-2-base to {target_dir}...")
start_t = time.time()

snapshot_download(
    repo_id="microsoft/Florence-2-base",
    local_dir=target_dir,
    local_dir_use_symlinks=False,
    ignore_patterns=["*.msgpack", "*.h5", "*.ot", "flax_model.msgpack", "tf_model.h5"]
)

elapsed = round(time.time() - start_t, 2)
print(f"[Florence-2] Download completed in {elapsed}s.")
print(f"[Florence-2] Model directory files: {os.listdir(target_dir)}")
