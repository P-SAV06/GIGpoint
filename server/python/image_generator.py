import sys
import json
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import cv2
import numpy as np

# Import our dedicated AI Image Enhancer
from image_enhancer import enhance_local_photographic

def get_font(size, bold=False):
    """Attempt to load a clean system font, falling back to default."""
    font_paths = [
        "C:\\Windows\\Fonts\\arialbd.ttf" if bold else "C:\\Windows\\Fonts\\arial.ttf",
        "C:\\Windows\\Fonts\\segoeuib.ttf" if bold else "C:\\Windows\\Fonts\\segoeui.ttf",
        "C:\\Windows\\Fonts\\calibrib.ttf" if bold else "C:\\Windows\\Fonts\\calibri.ttf",
    ]
    for p in font_paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()

def draw_rounded_rectangle(draw, bounds, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(bounds, radius=radius, fill=fill, outline=outline, width=width)

def prepare_base_image(source_path, target_width=1080, target_height=1080, zoom=1.0, preset="PRODUCT_POST"):
    """
    Load and enhance authentic product image using AI photographic enhancement pipeline.
    Preserves 100% of authentic saree color, weave, motifs, border, and garment shape.
    """
    if not source_path or not os.path.exists(source_path):
        base = Image.new("RGB", (target_width, target_height), (15, 23, 42))
        return base

    temp_enhanced = source_path + f"_{preset}_tmp.jpg"
    try:
        enhance_local_photographic(
            source_path,
            temp_enhanced,
            preset=preset,
            target_width=target_width,
            target_height=target_height,
            zoom=zoom
        )
        if os.path.exists(temp_enhanced):
            enhanced_img = Image.open(temp_enhanced).convert("RGB")
            os.remove(temp_enhanced)
            return enhanced_img
    except Exception as e:
        print(f"[ImageGenerator] Note: Enhancement fallback due to: {e}")

    # Fallback to direct crop/scale if enhancement encounters any edge case
    src = Image.open(source_path).convert("RGB")
    src_w, src_h = src.size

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
        return resized.crop((left, 0, left + target_width, target_height))
    else:
        scale_factor = target_width / src_w
        new_w = target_width
        new_h = int(src_h * scale_factor)
        resized = src.resize((new_w, new_h), Image.LANCZOS)
        top = (new_h - target_height) // 2
        return resized.crop((0, top, target_width, top + target_height))

def generate_product_post(source_path, output_path, data, width=1080, height=1080):
    """Generate branded 1:1 Product Post with enhanced product photography."""
    img = prepare_base_image(source_path, width, height, preset="PRODUCT_POST")
    
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # 1. Top Luxury Brand Bar
    draw_rounded_rectangle(draw, (36, 36, width - 36, 96), radius=16, fill=(15, 23, 42, 225), outline=(217, 119, 6, 180), width=2)
    font_brand = get_font(22, bold=True)
    draw.text((60, 52), "KALADHAR  •  HERITAGE HANDLOOMS", fill=(253, 230, 138, 255), font=font_brand)

    # 2. Bottom Gradient Vignette for crisp text legibility
    for y in range(height - 340, height):
        alpha = int(((y - (height - 340)) / 340.0) ** 1.5 * 240)
        draw.line([(0, y), (width, y)], fill=(10, 15, 30, alpha))

    # 3. Bottom Glass Card
    card_top = height - 260
    card_bottom = height - 48
    draw_rounded_rectangle(draw, (36, card_top, width - 36, card_bottom), radius=20, fill=(15, 23, 42, 235), outline=(51, 65, 85, 200), width=2)

    product_name = str(data.get("productName") or "Handloom Saree")
    category = str(data.get("category") or "Handcrafted Collection")
    price = data.get("price")

    # Product Title
    font_title = get_font(34, bold=True)
    draw.text((64, card_top + 28), product_name[:38], fill=(255, 255, 255, 255), font=font_title)

    # Category Badge
    font_cat = get_font(18, bold=True)
    cat_text = category.upper()
    cat_w = len(cat_text) * 11 + 24
    draw_rounded_rectangle(draw, (64, card_top + 80, 64 + cat_w, card_top + 116), radius=10, fill=(30, 41, 59, 255), outline=(71, 85, 105, 255), width=1)
    draw.text((76, card_top + 88), cat_text, fill=(148, 163, 184, 255), font=font_cat)

    # Price Tag & CTA Container
    if price is not None:
        price_text = f"ONLY Rs. {int(price):,}" if isinstance(price, (int, float)) else f"ONLY Rs. {price}"
        font_price = get_font(28, bold=True)
        draw.text((width - 290, card_top + 32), price_text, fill=(251, 191, 36, 255), font=font_price)

    # CTA Pill
    cta_text = "SHOP THE COLLECTION  ->"
    font_cta = get_font(18, bold=True)
    cta_w = 260
    draw_rounded_rectangle(draw, (width - 64 - cta_w, card_top + 80, width - 64, card_top + 124), radius=12, fill=(217, 119, 6, 255), outline=(245, 158, 11, 255), width=1)
    draw.text((width - 64 - cta_w + 20, card_top + 92), cta_text, fill=(255, 255, 255, 255), font=font_cta)

    final_img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    final_img.save(output_path, "JPEG", quality=95)

def generate_offer_banner(source_path, output_path, data, width=1080, height=1080):
    """Generate high-impact Offer Banner with enhanced photography and verified price & offer."""
    img = prepare_base_image(source_path, width, height, preset="OFFER_BANNER")
    dimmed = ImageEnhance.Brightness(img).enhance(0.78)

    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Dark background wash
    draw.rectangle((0, 0, width, height), fill=(10, 15, 30, 85))

    # Top Brand Header
    draw_rounded_rectangle(draw, (48, 48, width - 48, 112), radius=18, fill=(15, 23, 42, 230), outline=(217, 119, 6, 220), width=2)
    font_brand = get_font(24, bold=True)
    draw.text((76, 68), "KALADHAR  •  EXCLUSIVE PROMOTION", fill=(253, 230, 138, 255), font=font_brand)

    # Center Hero Offer Box
    center_y = height // 2
    box_top = center_y - 180
    box_bottom = center_y + 180
    draw_rounded_rectangle(draw, (72, box_top, width - 72, box_bottom), radius=28, fill=(15, 23, 42, 245), outline=(245, 158, 11, 255), width=3)

    product_name = str(data.get("productName") or "Handloom Masterpiece")
    offer = str(data.get("offer") or "SPECIAL OFFER")
    price = data.get("price")

    # Title inside box
    font_prod = get_font(32, bold=True)
    draw.text((108, box_top + 36), product_name[:34], fill=(255, 255, 255, 255), font=font_prod)

    # Offer Badge
    font_offer = get_font(46, bold=True)
    draw.text((108, box_top + 92), f"OFFER: {offer}", fill=(245, 158, 11, 255), font=font_offer)

    # Verified Price
    if price is not None:
        price_text = f"PRICE: Rs. {int(price):,}" if isinstance(price, (int, float)) else f"PRICE: Rs. {price}"
        font_price = get_font(34, bold=True)
        draw.text((108, box_top + 172), price_text, fill=(52, 211, 153, 255), font=font_price)

    # Bottom CTA Strip
    draw_rounded_rectangle(draw, (48, height - 120, width - 48, height - 48), radius=16, fill=(217, 119, 6, 255), outline=(245, 158, 11, 255), width=1)
    font_cta_bottom = get_font(22, bold=True)
    draw.text((width // 2 - 180, height - 94), "CLAIM OFFER  •  LIMITED TIME ONLY", fill=(255, 255, 255, 255), font=font_cta_bottom)

    final_img = Image.alpha_composite(dimmed.convert("RGBA"), overlay).convert("RGB")
    final_img.save(output_path, "JPEG", quality=95)

def generate_carousel_slide(source_path, output_path, data, slide_number=1, width=1080, height=1080):
    """Generate branded 1:1 Carousel Slide with preset-specific photographic enhancement."""
    zoom = 1.35 if slide_number == 2 else 1.0
    preset = f"CAROUSEL_SLIDE_{slide_number}"
    img = prepare_base_image(source_path, width, height, zoom=zoom, preset=preset)
    
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Top Slide Index Indicator
    slide_labels = {
        1: "01 / 03  •  HERO SHOWCASE",
        2: "02 / 03  •  TEXTURE & CRAFTSMANSHIP",
        3: "03 / 03  •  OFFER & AVAILABILITY",
    }
    label = slide_labels.get(slide_number, f"0{slide_number} / 03")

    draw_rounded_rectangle(draw, (36, 36, 420, 92), radius=14, fill=(15, 23, 42, 230), outline=(217, 119, 6, 180), width=2)
    font_idx = get_font(20, bold=True)
    draw.text((56, 52), label, fill=(253, 230, 138, 255), font=font_idx)

    product_name = str(data.get("productName") or "Handloom Heritage")
    category = str(data.get("category") or "Handloom Collection")
    price = data.get("price")
    offer = data.get("offer")

    card_top = height - 240
    card_bottom = height - 48
    draw_rounded_rectangle(draw, (36, card_top, width - 36, card_bottom), radius=20, fill=(15, 23, 42, 235), outline=(51, 65, 85, 200), width=2)

    if slide_number == 1:
        font_title = get_font(34, bold=True)
        draw.text((64, card_top + 28), product_name[:36], fill=(255, 255, 255, 255), font=font_title)
        
        font_sub = get_font(20, bold=False)
        draw.text((64, card_top + 80), f"Category: {category}  •  Pure Handloom Tradition", fill=(148, 163, 184, 255), font=font_sub)

        font_swipe = get_font(18, bold=True)
        draw.text((width - 240, card_top + 80), "SWIPE FOR DETAILS ->", fill=(251, 191, 36, 255), font=font_swipe)

    elif slide_number == 2:
        font_title = get_font(32, bold=True)
        draw.text((64, card_top + 28), "Intricate Craftsmanship & Texture", fill=(255, 255, 255, 255), font=font_title)

        font_sub = get_font(20, bold=False)
        draw.text((64, card_top + 80), "Authentic handwoven weave with traditional artisanal borders", fill=(148, 163, 184, 255), font=font_sub)

        font_swipe = get_font(18, bold=True)
        draw.text((width - 220, card_top + 80), "SWIPE FOR OFFER ->", fill=(251, 191, 36, 255), font=font_swipe)

    else:
        font_title = get_font(32, bold=True)
        draw.text((64, card_top + 26), f"Special Offer: {offer or 'Direct from Weavers'}", fill=(52, 211, 153, 255), font=font_title)

        if price is not None:
            price_text = f"Price: Rs. {int(price):,}" if isinstance(price, (int, float)) else f"Price: Rs. {price}"
            font_price = get_font(26, bold=True)
            draw.text((64, card_top + 80), price_text, fill=(251, 191, 36, 255), font=font_price)

        draw_rounded_rectangle(draw, (width - 280, card_top + 68, width - 64, card_top + 120), radius=12, fill=(217, 119, 6, 255), outline=(245, 158, 11, 255), width=1)
        font_cta = get_font(18, bold=True)
        draw.text((width - 256, card_top + 82), "EXPLORE & BUY ->", fill=(255, 255, 255, 255), font=font_cta)

    final_img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    final_img.save(output_path, "JPEG", quality=95)

def main():
    if len(sys.argv) < 5:
        print("Usage: python image_generator.py <assetType> <sourceImagePath> <outputPath> <jsonPayload>")
        sys.exit(1)

    asset_type = sys.argv[1]
    source_path = sys.argv[2]
    output_path = sys.argv[3]
    payload_str = sys.argv[4]

    try:
        data = json.loads(payload_str)
    except Exception as e:
        print(f"Error parsing JSON payload: {e}")
        sys.exit(1)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    if asset_type == "PRODUCT_POST":
        generate_product_post(source_path, output_path, data)
    elif asset_type == "OFFER_BANNER":
        generate_offer_banner(source_path, output_path, data)
    elif asset_type == "CAROUSEL_SLIDE_1":
        generate_carousel_slide(source_path, output_path, data, slide_number=1)
    elif asset_type == "CAROUSEL_SLIDE_2":
        generate_carousel_slide(source_path, output_path, data, slide_number=2)
    elif asset_type == "CAROUSEL_SLIDE_3":
        generate_carousel_slide(source_path, output_path, data, slide_number=3)
    else:
        print(f"Unknown asset type: {asset_type}")
        sys.exit(1)

    print(f"SUCCESS: Generated {asset_type} at {output_path}")

if __name__ == "__main__":
    main()
