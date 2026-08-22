import os
import sys
import time
import torch
from PIL import Image, ImageDraw

print("==================================================")
print("  FLORENCE-2 GPU SEMANTIC INFERENCE TEST")
print("==================================================")

model_path = os.path.abspath("./models/florence2")
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Device: {device} ({torch.cuda.get_device_name(0) if device == 'cuda' else 'CPU'})")

from transformers import AutoProcessor, AutoModelForCausalLM

start_load = time.time()
print(f"Loading model from {model_path} onto {device}...")
model = AutoModelForCausalLM.from_pretrained(
    model_path,
    trust_remote_code=True,
    torch_dtype=torch.float16 if device == "cuda" else torch.float32,
    attn_implementation="eager"
).to(device)
processor = AutoProcessor.from_pretrained(model_path, trust_remote_code=True)
model.eval()
print(f"Model loaded in {round(time.time() - start_load, 2)}s.")

# Create test image with simulated saree
test_img = Image.new("RGB", (1080, 1920), (15, 23, 42))
draw = ImageDraw.Draw(test_img)
draw.rectangle([180, 300, 900, 1600], fill=(212, 175, 55), outline=(255, 215, 0), width=6)

# Test Object Detection <OD>
start_inf = time.time()
prompt = "<OD>"
inputs = processor(text=prompt, images=test_img, return_tensors="pt")
inputs = {k: v.to(device) if isinstance(v, torch.Tensor) else v for k, v in inputs.items()}
if device == "cuda" and "pixel_values" in inputs:
    inputs["pixel_values"] = inputs["pixel_values"].to(torch.float16)

with torch.no_grad():
    generated_ids = model.generate(
        input_ids=inputs["input_ids"],
        pixel_values=inputs.get("pixel_values"),
        max_new_tokens=512,
        do_sample=False,
        num_beams=2,
    )

generated_text = processor.batch_decode(generated_ids, skip_special_tokens=False)[0]
parsed_od = processor.post_process_generation(
    generated_text,
    task=prompt,
    image_size=(test_img.width, test_img.height)
)
inf_time = round(time.time() - start_inf, 2)
vram_alloc = round(torch.cuda.memory_allocated(0) / (1024 ** 2), 1) if device == "cuda" else 0

print(f"Inference Time: {inf_time}s")
print(f"VRAM Allocated: {vram_alloc} MB")
print(f"Parsed <OD> Result: {parsed_od}")

# Test Detailed Caption <DETAILED_CAPTION>
start_cap = time.time()
prompt_cap = "<DETAILED_CAPTION>"
inputs_cap = processor(text=prompt_cap, images=test_img, return_tensors="pt")
inputs_cap = {k: v.to(device) if isinstance(v, torch.Tensor) else v for k, v in inputs_cap.items()}
if device == "cuda" and "pixel_values" in inputs_cap:
    inputs_cap["pixel_values"] = inputs_cap["pixel_values"].to(torch.float16)

with torch.no_grad():
    generated_ids_cap = model.generate(
        input_ids=inputs_cap["input_ids"],
        pixel_values=inputs_cap.get("pixel_values"),
        max_new_tokens=256,
        do_sample=False,
        num_beams=2,
    )

gen_cap_text = processor.batch_decode(generated_ids_cap, skip_special_tokens=False)[0]
parsed_cap = processor.post_process_generation(
    gen_cap_text,
    task=prompt_cap,
    image_size=(test_img.width, test_img.height)
)
print(f"Caption Time: {round(time.time() - start_cap, 2)}s")
print(f"Parsed <DETAILED_CAPTION> Result: {parsed_cap}")
print("==================================================")
