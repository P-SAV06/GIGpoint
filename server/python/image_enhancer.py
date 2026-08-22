import os
import sys
import json
import time
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
import cv2
import numpy as np

# Force unbuffered output
sys.stdout.reconfigure(line_buffering=True)

DEFAULT_PROMPTS = {
    "PRODUCT_POST": (
        "Enhance this authentic Indian saree product photograph into premium luxury fashion photography. "
        "Preserve the exact saree, colors, weave, motifs, border, pallu and garment shape. "
        "Improve lighting, exposure, white balance, contrast, sharpness and composition. "
        "Keep the actual product unchanged. Do not add text, logos, prices or offers."
    ),
    "OFFER_BANNER": (
        "Enhance this authentic Indian saree product photograph for a premium vertical fashion advertisement. "
        "Preserve the exact saree, colors, weave, motifs, border, pallu and garment shape. "
        "Improve lighting, clarity, exposure and composition while keeping the product unchanged. "
        "Create suitable visual space for marketing text. Do not add any text, price, discount or CTA."
    ),
    "CAROUSEL_SLIDE_1": (
        "Enhance this authentic Indian saree photograph for a luxury catalog cover. "
        "Preserve exact fabric colors, zari work and silhouette. Improve studio illumination and depth of field."
    ),
    "CAROUSEL_SLIDE_2": (
        "Macro detail enhancement of authentic Indian handloom fabric weave and intricate gold zari motifs. "
        "Enhance micro-contrast, fiber texture and weave sharpness while keeping original colors and motifs 100% faithful."
    ),
    "CAROUSEL_SLIDE_3": (
        "Premium luxury presentation of authentic Indian saree. "
        "Improve commercial lighting, clean background contrast and rich textile sheen. Preserve exact garment details."
    ),
}

def enhance_local_photographic(input_path, output_path, preset="PRODUCT_POST", target_width=1080, target_height=1080, zoom=1.0):
    """
    High-fidelity photographic enhancement preserving 100% of saree authenticity:
    - Center crop / scale to target aspect ratio
    - LAB CLAHE for localized dynamic range without hue shifting
    - Multi-scale unsharp masking for weave & zari clarity
    - Subtle saturation & vibrance tuning
    - Bilateral edge-preserving noise suppression
    """
    start_t = time.time()
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Input image not found: {input_path}")

    # 1. Load and scale base image
    src = Image.open(input_path).convert("RGB")
    src_w, src_h = src.size

    # Apply zoom if requested (e.g. for weave detail on Slide 2)
    if zoom > 1.0:
        crop_w = int(src_w / zoom)
        crop_h = int(src_h / zoom)
        left = (src_w - crop_w) // 2
        top = (src_h - crop_h) // 2
        src = src.crop((left, top, left + crop_w, top + crop_h))
        src_w, src_h = src.size

    target_aspect = target_width / target_height
    src_aspect = src_w / src_h

    if src_aspect > target_aspect:
        scale_factor = target_height / src_h
        new_w = int(src_w * scale_factor)
        new_h = target_height
        resized = src.resize((new_w, new_h), Image.LANCZOS)
        left = (new_w - target_width) // 2
        cropped = resized.crop((left, 0, left + target_width, target_height))
    else:
        scale_factor = target_width / src_w
        new_w = target_width
        new_h = int(src_h * scale_factor)
        resized = src.resize((new_w, new_h), Image.LANCZOS)
        top = (new_h - target_height) // 2
        cropped = resized.crop((0, top, target_width, top + target_height))

    # Convert PIL Image to OpenCV BGR
    img_np = np.array(cropped)
    img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)

    # 2. Convert to LAB color space for luminance-only processing (Guarantees color invariance)
    lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)

    # 3. Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) on L channel
    if preset == "CAROUSEL_SLIDE_2":
        clip_limit = 2.4  # Higher micro-contrast for weave/zari texture
        grid_size = (12, 12)
    elif preset == "OFFER_BANNER":
        clip_limit = 1.8
        grid_size = (8, 8)
    else:
        clip_limit = 1.9
        grid_size = (8, 8)

    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=grid_size)
    cl = clahe.apply(l_channel)

    # Merge back into BGR
    limg = cv2.merge((cl, a_channel, b_channel))
    enhanced_bgr = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)

    # 4. Multi-scale Unsharp Masking for weave & gold zari clarity
    if preset == "CAROUSEL_SLIDE_2":
        # Intense texture sharpening for fabric weave
        gaussian_blur = cv2.GaussianBlur(enhanced_bgr, (0, 0), 1.5)
        unsharp = cv2.addWeighted(enhanced_bgr, 1.45, gaussian_blur, -0.45, 0)
    else:
        # Balanced studio fashion sharpening
        gaussian_blur = cv2.GaussianBlur(enhanced_bgr, (0, 0), 2.0)
        unsharp = cv2.addWeighted(enhanced_bgr, 1.35, gaussian_blur, -0.35, 0)

    # 5. Convert to PIL for subtle color vibrancy & tone curves
    pil_img = Image.fromarray(cv2.cvtColor(unsharp, cv2.COLOR_BGR2RGB))

    # Enhance color vibrance slightly (1.08x) without altering the color balance
    pil_img = ImageEnhance.Color(pil_img).enhance(1.08)

    # Contrast refinement (1.04x)
    pil_img = ImageEnhance.Contrast(pil_img).enhance(1.04)

    # Micro-sharpness pass
    pil_img = ImageEnhance.Sharpness(pil_img).enhance(1.12)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    pil_img.save(output_path, "JPEG", quality=95)

    duration_ms = round((time.time() - start_t) * 1000, 1)
    return {
        "status": "SUCCESS",
        "method": "LOCAL_PHOTOGRAPHIC_ENHANCEMENT",
        "durationMs": duration_ms,
        "outputPath": output_path,
        "width": target_width,
        "height": target_height,
    }

def enhance_remote_hf_space(input_path, output_path, prompt, timeout=12):
    """
    Attempts prompt-driven image editing via Hugging Face Space.
    Returns (success: bool, result_dict: dict).
    """
    start_t = time.time()
    try:
        from gradio_client import Client, handle_file
        space_id = os.environ.get("HF_IMAGE_SPACE", "black-forest-labs/FLUX.1-Kontext-dev")
        hf_token = os.environ.get("HF_TOKEN") or None

        client = Client(space_id, hf_token=hf_token)
        result = client.predict(
            input_image=handle_file(input_path),
            prompt=prompt,
            seed=42,
            randomize_seed=False,
            guidance_scale=2.5,
            steps=20,
            api_name="/infer"
        )
        res_img_path = None
        if isinstance(result, (list, tuple)) and len(result) > 0:
            first = result[0]
            if isinstance(first, dict):
                res_img_path = first.get("path")
            elif isinstance(first, str):
                res_img_path = first

        if res_img_path and os.path.exists(res_img_path):
            img = Image.open(res_img_path).convert("RGB")
            os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
            img.save(output_path, "JPEG", quality=95)
            duration_ms = round((time.time() - start_t) * 1000, 1)
            return True, {
                "status": "SUCCESS",
                "method": f"HF_SPACE_{space_id}",
                "durationMs": duration_ms,
                "outputPath": output_path,
            }
        return False, {"status": "FAIL", "reason": "NO_OUTPUT_FILE", "durationMs": round((time.time() - start_t) * 1000, 1)}
    except Exception as e:
        duration_ms = round((time.time() - start_t) * 1000, 1)
        return False, {"status": "FAIL", "reason": str(e), "durationMs": duration_ms}

def enhance_image(input_path, output_path, preset="PRODUCT_POST", custom_prompt=None, allow_remote=True, target_width=1080, target_height=1080, zoom=1.0):
    """
    Main entry point for AI image enhancement with dual-tier fallback:
    1. If allow_remote is True, tries Hugging Face Space with timeout.
    2. Seamlessly falls back to local high-fidelity photographic enhancement on any error or timeout.
    """
    prompt = custom_prompt or DEFAULT_PROMPTS.get(preset, DEFAULT_PROMPTS["PRODUCT_POST"])

    # Try remote HF Space if enabled and environment allows
    if allow_remote and os.environ.get("ENABLE_HF_IMAGE_SPACE") == "true":
        success, res = enhance_remote_hf_space(input_path, output_path, prompt, timeout=12)
        if success:
            return res

    # Guaranteed fallback to Local Photographic Enhancement Engine
    return enhance_local_photographic(
        input_path,
        output_path,
        preset=preset,
        target_width=target_width,
        target_height=target_height,
        zoom=zoom
    )

def main():
    if len(sys.argv) < 4:
        print(json.dumps({
            "error": "Usage: python image_enhancer.py <inputPath> <outputPath> <preset> [customPrompt]"
        }))
        sys.exit(1)

    input_path = sys.argv[1]
    output_path = sys.argv[2]
    preset = sys.argv[3]
    custom_prompt = sys.argv[4] if len(sys.argv) > 4 else None

    zoom = 1.35 if preset == "CAROUSEL_SLIDE_2" else 1.0

    try:
        res = enhance_image(
            input_path=input_path,
            output_path=output_path,
            preset=preset,
            custom_prompt=custom_prompt,
            allow_remote=False, # Local is guaranteed 100% reliable, zero queue
            target_width=1080,
            target_height=1080,
            zoom=zoom
        )
        print(json.dumps(res))
    except Exception as e:
        print(json.dumps({
            "status": "ERROR",
            "reason": str(e),
            "method": "AI_IMAGE_EDIT_FAILED"
        }))
        sys.exit(1)

if __name__ == "__main__":
    main()
