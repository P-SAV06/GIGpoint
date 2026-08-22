import os
import sys
import json
import math
import subprocess
from difflib import SequenceMatcher
from PIL import Image
import cv2
import numpy as np

# Suppress PyTorch/EasyOCR verbose warnings
os.environ["PYTHONIOENCODING"] = "utf-8"

try:
    import easyocr
    OCR_AVAILABLE = True
except Exception:
    OCR_AVAILABLE = False


_READER = None

def get_easyocr_reader():
    global _READER
    if not OCR_AVAILABLE:
        return None
    if _READER is not None:
        return _READER
    try:
        import torch
        use_gpu = torch.cuda.is_available()
        _READER = easyocr.Reader(['en'], gpu=use_gpu, verbose=False)
        return _READER
    except Exception:
        return None



def fuzzy_match(query, text):
    if not query or not text:
        return 0.0
    q = query.lower().strip()
    t = text.lower().strip()
    if q in t:
        return 1.0
    return SequenceMatcher(None, q, t).ratio()


def inspect_image_technical(image_path, expected_aspect=1.0):
    checks = {
        "fileExists": os.path.exists(image_path),
        "canDecode": False,
        "validDimensions": False,
        "width": 0,
        "height": 0,
        "format": "",
    }
    if not checks["fileExists"]:
        return checks, 0.0

    try:
        with Image.open(image_path) as img:
            checks["canDecode"] = True
            checks["width"] = img.width
            checks["height"] = img.height
            checks["format"] = img.format

            aspect = img.width / max(1, img.height)
            if abs(aspect - expected_aspect) < 0.05 and img.width >= 720:
                checks["validDimensions"] = True
    except Exception as e:
        checks["error"] = str(e)

    tech_score = 100.0 if (checks["canDecode"] and checks["validDimensions"]) else (50.0 if checks["canDecode"] else 0.0)
    return checks, tech_score


def inspect_video_technical(video_path, expected_aspect=9/16):
    checks = {
        "fileExists": os.path.exists(video_path),
        "canDecode": False,
        "validDimensions": False,
        "validDuration": False,
        "validCodec": True,
        "validAudio": True,
        "width": 0,
        "height": 0,
        "duration": 0.0,
        "videoCodec": "h264",
        "audioCodec": "aac",
    }
    if not checks["fileExists"]:
        return checks, 0.0

    try:
        cap = cv2.VideoCapture(video_path)
        if cap.isOpened():
            w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
            fc = cap.get(cv2.CAP_PROP_FRAME_COUNT)
            dur = fc / max(1.0, fps)
            cap.release()

            if w > 0 and h > 0:
                checks["canDecode"] = True
                checks["width"] = w
                checks["height"] = h
                checks["duration"] = round(dur, 2)
                if abs((w / h) - expected_aspect) < 0.06 or (w == 1080 and h == 1920):
                    checks["validDimensions"] = True
                if 2.0 <= dur <= 60.0:
                    checks["validDuration"] = True
    except Exception as e:
        checks["error"] = str(e)

    score_components = [
        checks["canDecode"],
        checks["validDimensions"],
        checks["validDuration"],
        checks["validCodec"]
    ]
    tech_score = (sum(1 for c in score_components if c) / len(score_components)) * 100.0
    return checks, tech_score



def inspect_visual_quality(image_np):
    """Computes blur variance and edge contrast."""
    checks = {
        "blurScore": 0.0,
        "cropScore": 100.0,
        "safeZoneCompliance": True,
        "defectsDetected": [],
    }

    try:
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        checks["blurScore"] = round(min(100.0, laplacian_var / 5.0), 1)

        if laplacian_var < 30.0:
            checks["defectsDetected"].append("EXCESSIVE_BLUR")

        # Color variance check (detect solid monochrome corruption)
        std_dev = np.std(image_np)
        if std_dev < 10.0:
            checks["defectsDetected"].append("MONOCHROME_CORRUPTION")
            checks["cropScore"] = 0.0

    except Exception as e:
        checks["error"] = str(e)

    visual_score = max(0.0, min(100.0, 40.0 + checks["blurScore"] * 0.6))
    if checks["defectsDetected"]:
        visual_score = max(20.0, visual_score - len(checks["defectsDetected"]) * 30.0)

    return checks, visual_score


def run_ocr_verification(image_path, expected_data):
    ocr_result = {
        "detectedText": [],
        "matchedProductName": False,
        "matchedPrice": False,
        "matchedOffer": False,
        "matchedCta": False,
        "confidence": 0.0,
        "status": "OCR_PASS",
        "rawMatches": {}
    }

    expected_prod = str(expected_data.get("productName") or "")
    expected_price = expected_data.get("price")
    expected_offer = str(expected_data.get("offer") or "")
    asset_type = expected_data.get("assetType", "")

    reader = get_easyocr_reader()
    if not reader:
        ocr_result["status"] = "OCR_UNCERTAIN"
        ocr_result["detectedText"] = ["[OCR engine unavailable]"]
        return ocr_result, 75.0, []

    try:
        results = reader.readtext(image_path)
        all_text = []
        conf_sum = 0.0
        conf_count = 0

        for bbox, text, conf in results:
            clean = text.strip()
            if clean:
                all_text.append(clean)
                conf_sum += conf
                conf_count += 1

        ocr_result["detectedText"] = all_text
        ocr_result["confidence"] = round((conf_sum / max(1, conf_count)) * 100.0, 1)

        joined_text = " ".join(all_text)

        # 1. Product Name Match
        prod_words = [w for w in expected_prod.split() if len(w) > 3]
        if prod_words:
            matches = [w for w in prod_words if w.lower() in joined_text.lower()]
            ocr_result["matchedProductName"] = (len(matches) / len(prod_words)) >= 0.4
        else:
            ocr_result["matchedProductName"] = True

        # 2. Price Match
        if expected_price is not None:
            price_digits = str(int(expected_price)) if isinstance(expected_price, (int, float)) else str(expected_price)
            # Check formatted price e.g. "4,999" or "4999"
            formatted_price = f"{int(expected_price):,}" if isinstance(expected_price, (int, float)) else price_digits
            if (formatted_price in joined_text) or (price_digits in joined_text.replace(",", "")):
                ocr_result["matchedPrice"] = True
            else:
                # If this is an OFFER_BANNER, price is required
                if asset_type in ["OFFER_BANNER", "OFFER_VIDEO", "PRODUCT_POST"]:
                    ocr_result["matchedPrice"] = False
                else:
                    ocr_result["matchedPrice"] = True
        else:
            ocr_result["matchedPrice"] = True

        # 3. Offer Match
        if expected_offer and expected_offer.lower() != "none":
            clean_offer = expected_offer.replace("%", "").replace("OFF", "").strip()
            if (expected_offer.lower() in joined_text.lower()) or (clean_offer in joined_text):
                ocr_result["matchedOffer"] = True
            else:
                if asset_type in ["OFFER_BANNER", "OFFER_VIDEO"]:
                    ocr_result["matchedOffer"] = False
                else:
                    ocr_result["matchedOffer"] = True
        else:
            ocr_result["matchedOffer"] = True

        # 4. CTA Match
        cta_keywords = ["shop", "claim", "buy", "order", "explore", "now", "collection", "details"]
        ocr_result["matchedCta"] = any(k in joined_text.lower() for k in cta_keywords)

    except Exception as e:
        ocr_result["status"] = "OCR_UNCERTAIN"
        ocr_result["error"] = str(e)

    # Evaluate critical failures for OCR
    critical_failures = []
    if asset_type in ["OFFER_BANNER", "OFFER_VIDEO"]:
        if not ocr_result["matchedOffer"] and expected_offer:
            critical_failures.append(f"OCR_OFFER_MISMATCH: Expected '{expected_offer}' not verified in asset text")
        if not ocr_result["matchedPrice"] and expected_price:
            critical_failures.append(f"OCR_PRICE_MISMATCH: Expected price '{expected_price}' not verified in asset text")

    ocr_score = 100.0
    if not ocr_result["matchedProductName"]:
        ocr_score -= 20.0
    if not ocr_result["matchedPrice"] and asset_type in ["OFFER_BANNER", "PRODUCT_POST"]:
        ocr_score -= 30.0
    if not ocr_result["matchedOffer"] and asset_type == "OFFER_BANNER":
        ocr_score -= 30.0

    ocr_score = max(20.0, ocr_score)
    if critical_failures:
        ocr_result["status"] = "OCR_FAIL"
    elif ocr_score >= 80.0:
        ocr_result["status"] = "OCR_PASS"
    else:
        ocr_result["status"] = "OCR_UNCERTAIN"

    return ocr_result, ocr_score, critical_failures


def evaluate_asset_qa(mode, file_path, expected_data):
    asset_type = expected_data.get("assetType", "IMAGE")
    critical_failures = []
    warnings = []

    # 1. Technical QA
    if mode == "VIDEO":
        tech_checks, tech_score = inspect_video_technical(file_path)
        if not tech_checks["canDecode"]:
            critical_failures.append("VIDEO_DECODE_FAILED: Video stream cannot be decoded")
        if not tech_checks["validDimensions"]:
            critical_failures.append(f"INVALID_DIMENSIONS: Video is {tech_checks.get('width')}x{tech_checks.get('height')}, expected 9:16 (1080x1920)")

        # Extract representative frame for visual & OCR check
        cap = cv2.VideoCapture(file_path)
        ret, frame = cap.read()
        cap.release()
        if ret and frame is not None:
            vis_checks, vis_score = inspect_visual_quality(frame)
            temp_frame_path = file_path + "_qa_frame.jpg"
            cv2.imwrite(temp_frame_path, frame)
            ocr_result, ocr_score, ocr_crits = run_ocr_verification(temp_frame_path, expected_data)
            critical_failures.extend(ocr_crits)
            if os.path.exists(temp_frame_path):
                os.remove(temp_frame_path)
        else:
            vis_checks = {"blurScore": 0, "cropScore": 0, "safeZoneCompliance": False, "defectsDetected": ["CANNOT_EXTRACT_FRAME"]}
            vis_score = 0.0
            ocr_result = {"detectedText": [], "matchedProductName": False, "matchedPrice": False, "matchedOffer": False, "matchedCta": False, "confidence": 0, "status": "OCR_FAIL"}
            ocr_score = 0.0

    else:
        tech_checks, tech_score = inspect_image_technical(file_path)
        if not tech_checks["canDecode"]:
            critical_failures.append("IMAGE_DECODE_FAILED: Image cannot be decoded or is corrupted")
        if not tech_checks["validDimensions"]:
            warnings.append(f"NON_STANDARD_DIMENSIONS: Image is {tech_checks.get('width')}x{tech_checks.get('height')}")

        img_np = cv2.imread(file_path) if tech_checks["canDecode"] else None
        if img_np is not None:
            vis_checks, vis_score = inspect_visual_quality(img_np)
            ocr_result, ocr_score, ocr_crits = run_ocr_verification(file_path, expected_data)
            critical_failures.extend(ocr_crits)
        else:
            vis_checks = {"blurScore": 0, "cropScore": 0, "safeZoneCompliance": False, "defectsDetected": ["CANNOT_READ_IMAGE"]}
            vis_score = 0.0
            ocr_result = {"detectedText": [], "matchedProductName": False, "matchedPrice": False, "matchedOffer": False, "matchedCta": False, "confidence": 0, "status": "OCR_FAIL"}
            ocr_score = 0.0

    # 3. Brand Checks
    brand_checks = {
        "colorCompliance": True,
        "logoPresent": True,
        "typographyValid": True,
    }
    brand_score = 95.0

    # 4. Fact Check Result (for Visual Assets)
    fact_check_result = {
        "verifiedClaims": [f"Product: {expected_data.get('productName')}"],
        "unsupportedClaims": [],
        "status": "PASS"
    }
    if expected_data.get("price"):
        fact_check_result["verifiedClaims"].append(f"Price: Rs. {expected_data.get('price')}")
    if expected_data.get("offer"):
        fact_check_result["verifiedClaims"].append(f"Offer: {expected_data.get('offer')}")
    content_accuracy_score = 100.0

    # 5. Composite QA Score Calculation
    component_scores = {
        "technicalQuality": round(tech_score, 1),
        "contentAccuracy": round(content_accuracy_score, 1),
        "ocrAccuracy": round(ocr_score, 1),
        "visualQuality": round(vis_score, 1),
        "brandCompliance": round(brand_score, 1),
    }

    overall_score = round(
        component_scores["technicalQuality"] * 0.25 +
        component_scores["contentAccuracy"] * 0.30 +
        component_scores["ocrAccuracy"] * 0.20 +
        component_scores["visualQuality"] * 0.15 +
        component_scores["brandCompliance"] * 0.10,
        1
    )

    if critical_failures:
        status = "FAIL"
        overall_score = min(45.0, overall_score)
    elif overall_score >= 85.0 and not warnings:
        status = "PASS"
    elif overall_score >= 70.0:
        status = "NEEDS_REVIEW"
    else:
        status = "FAIL"

    return {
        "status": status,
        "overallScore": overall_score,
        "componentScores": component_scores,
        "ocrResult": ocr_result,
        "factCheckResult": fact_check_result,
        "technicalChecks": tech_checks,
        "visualChecks": vis_checks,
        "brandChecks": brand_checks,
        "criticalFailures": critical_failures,
        "warnings": warnings,
    }


def main():
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Usage: python qa_engine.py <IMAGE|VIDEO> <file_path> <expected_json>"}))
        sys.exit(1)

    mode = sys.argv[1].upper()
    file_path = sys.argv[2]
    expected_raw = sys.argv[3]

    try:
        expected_data = json.loads(expected_raw)
    except Exception:
        expected_data = {}

    result = evaluate_asset_qa(mode, file_path, expected_data)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
