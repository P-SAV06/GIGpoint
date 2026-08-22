"""
Kaladhar AI ContentFlow - Transparent Overlay Generator
Generates pixel-perfect 1080x1920 RGBA transparent overlay frames with safe margins,
verified product typography, price tags, and offer badges.
"""

import sys
import os
import json
from PIL import Image, ImageDraw, ImageFont

def get_font(size: int, bold: bool = False):
    """Attempts to load a standard system font, falling back to PIL default."""
    font_paths = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\calibrib.ttf" if bold else r"C:\Windows\Fonts\calibri.ttf",
    ]
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size)
            except Exception:
                pass
    return ImageFont.load_default()

def draw_rounded_card(
    draw: ImageDraw.ImageDraw,
    xy: tuple,
    radius: int,
    fill_color: tuple,
    border_color: tuple = None,
    border_width: int = 1
):
    """Draws a smooth rounded rectangle with optional border."""
    x0, y0, x1, y1 = xy
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=fill_color, outline=border_color, width=border_width)

def generate_overlay(payload: dict, output_path: str):
    strategy_type = payload.get("strategyType", "SHOWCASE")
    product_name = payload.get("productName", "Product")
    category = payload.get("category", "")
    price = payload.get("price")
    offer = payload.get("offer")

    # 1080 x 1920 Transparent Canvas
    img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Vertical safe area: Top margin 180px, Bottom margin 280px (to avoid social media UI buttons)
    if strategy_type == "SHOWCASE":
        # 1. Top Category & Brand Pill (Y: 180)
        pill_w, pill_h = 320, 52
        pill_x0 = (1080 - pill_w) // 2
        pill_y0 = 180
        draw_rounded_card(draw, (pill_x0, pill_y0, pill_x0 + pill_w, pill_y0 + pill_h), 26, (15, 23, 42, 210), (99, 102, 241, 160), 2)
        font_pill = get_font(22, bold=True)
        category_text = category.upper() if category else "PREMIUM COLLECTION"
        draw.text((540, pill_y0 + 26), category_text, font=font_pill, fill=(199, 210, 254, 255), anchor="mm")

        # 2. Bottom Hero Product Card (Y: 1540)
        card_w, card_h = 920, 190
        card_x0 = (1080 - card_w) // 2
        card_y0 = 1540
        draw_rounded_card(draw, (card_x0, card_y0, card_x0 + card_w, card_y0 + card_h), 28, (10, 15, 30, 230), (59, 130, 246, 120), 2)

        # Product Title
        font_title = get_font(38, bold=True)
        draw.text((card_x0 + 40, card_y0 + 55), product_name, font=font_title, fill=(255, 255, 255, 255), anchor="lm")

        # Price tag
        if price:
            font_price = get_font(34, bold=True)
            price_text = f"Rs. {int(price):,}"
            draw.text((card_x0 + 40, card_y0 + 125), price_text, font=font_price, fill=(147, 197, 253, 255), anchor="lm")

        # Optional Offer Badge
        if offer:
            badge_w, badge_h = 240, 56
            badge_x1 = card_x0 + card_w - 40
            badge_x0 = badge_x1 - badge_w
            badge_y0 = card_y0 + 95
            draw_rounded_card(draw, (badge_x0, badge_y0, badge_x1, badge_y0 + badge_h), 16, (234, 88, 12, 240), (255, 255, 255, 180), 2)
            font_badge = get_font(24, bold=True)
            draw.text((badge_x0 + badge_w // 2, badge_y0 + badge_h // 2), offer.upper(), font=font_badge, fill=(255, 255, 255, 255), anchor="mm")

    elif strategy_type == "LUXURY":
        # 1. Subtle Luxury Top Header (Y: 180)
        pill_w, pill_h = 280, 46
        pill_x0 = (1080 - pill_w) // 2
        pill_y0 = 180
        draw_rounded_card(draw, (pill_x0, pill_y0, pill_x0 + pill_w, pill_y0 + pill_h), 23, (18, 18, 18, 190), (217, 178, 93, 140), 1)
        font_pill = get_font(19, bold=True)
        draw.text((540, pill_y0 + 23), "LUXURY EDITION", font=font_pill, fill=(245, 214, 143, 255), anchor="mm")

        # 2. Minimal Elegant Bottom Bar (Y: 1600)
        card_w, card_h = 880, 140
        card_x0 = (1080 - card_w) // 2
        card_y0 = 1600
        draw_rounded_card(draw, (card_x0, card_y0, card_x0 + card_w, card_y0 + card_h), 24, (12, 12, 14, 215), (217, 178, 93, 120), 1)

        font_title = get_font(34, bold=True)
        draw.text((card_x0 + 40, card_y0 + 50), product_name, font=font_title, fill=(255, 248, 235, 255), anchor="lm")

        if price:
            font_price = get_font(28, bold=True)
            draw.text((card_x0 + 40, card_y0 + 95), f"Rs. {int(price):,}", font=font_price, fill=(217, 178, 93, 255), anchor="lm")

    elif strategy_type == "OFFER":
        # 1. High Impact Top Offer Flash Banner (Y: 180)
        banner_w, banner_h = 420, 68
        banner_x0 = (1080 - banner_w) // 2
        banner_y0 = 180
        draw_rounded_card(draw, (banner_x0, banner_y0, banner_x0 + banner_w, banner_y0 + banner_h), 34, (220, 38, 38, 245), (255, 255, 255, 220), 3)
        font_flash = get_font(30, bold=True)
        flash_text = f"SPECIAL OFFER: {offer.upper()}" if offer else "LIMITED TIME OFFER"
        draw.text((540, banner_y0 + 34), flash_text, font=font_flash, fill=(255, 255, 255, 255), anchor="mm")

        # 2. High-Impact Offer Bottom Card (Y: 1520)
        card_w, card_h = 940, 220
        card_x0 = (1080 - card_w) // 2
        card_y0 = 1520
        draw_rounded_card(draw, (card_x0, card_y0, card_x0 + card_w, card_y0 + card_h), 30, (15, 23, 42, 240), (234, 88, 12, 180), 3)

        # Title
        font_title = get_font(36, bold=True)
        draw.text((card_x0 + 40, card_y0 + 55), product_name, font=font_title, fill=(255, 255, 255, 255), anchor="lm")

        # Price
        if price:
            font_price = get_font(42, bold=True)
            draw.text((card_x0 + 40, card_y0 + 135), f"Rs. {int(price):,}", font=font_price, fill=(52, 211, 153, 255), anchor="lm")

        # Offer badge on right
        if offer:
            badge_w, badge_h = 280, 80
            badge_x1 = card_x0 + card_w - 35
            badge_x0 = badge_x1 - badge_w
            badge_y0 = card_y0 + 95
            draw_rounded_card(draw, (badge_x0, badge_y0, badge_x1, badge_y0 + badge_h), 20, (234, 88, 12, 255), (255, 255, 255, 220), 3)
            font_offer = get_font(34, bold=True)
            draw.text((badge_x0 + badge_w // 2, badge_y0 + badge_h // 2), offer.upper(), font=font_offer, fill=(255, 255, 255, 255), anchor="mm")

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    img.save(output_path, format="PNG")
    return output_path

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"success": False, "error": "Usage: python overlay_generator.py <json_payload> <output_png_path>"}))
        sys.exit(1)

    try:
        payload_arg = sys.argv[1]
        output_arg = sys.argv[2]
        payload_data = json.loads(payload_arg)
        res_path = generate_overlay(payload_data, output_arg)
        print(json.dumps({"success": True, "outputPath": res_path}))
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)
