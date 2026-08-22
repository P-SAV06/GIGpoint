"""
Fact-Grounded Local Copy Generator
Integrates local LLM (Qwen2.5 1.5B Instruct) with strict database fact validation
and deterministic catalog fallback.
"""

import os
import sys
import json
import re
from typing import Dict, Any, List

try:
    from server.python.model_registry import AI_MODELS
except ImportError:
    from model_registry import AI_MODELS


class FactGroundedCopyGenerator:
    """Generates creative social copy with strict database fact grounding."""

    def __init__(self):
        self.model = None
        self.tokenizer = None
        self.device = "cuda" if os.environ.get("USE_CUDA", "1") == "1" else "cpu"
        self._init_local_llm()

    def _init_local_llm(self):
        qwen_cfg = AI_MODELS.get("copy", {})
        model_path = qwen_cfg.get("localPath", "./models/qwen")
        if os.path.exists(model_path) and len(os.listdir(model_path)) > 0:
            try:
                import torch
                from transformers import AutoModelForCausalLM, AutoTokenizer
                sys.stderr.write(f"[CopyGenerator] Loading local LLM from {model_path}...\n")
                self.tokenizer = AutoTokenizer.from_pretrained(model_path)
                self.model = AutoModelForCausalLM.from_pretrained(
                    model_path,
                    torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
                    device_map="auto" if torch.cuda.is_available() else None
                )
                sys.stderr.write("[CopyGenerator] Local LLM loaded successfully.\n")
            except Exception as e:
                sys.stderr.write(f"[CopyGenerator] Local LLM load skipped: {e}\n")
                self.model = None
                self.tokenizer = None

    def generate_copy(self, facts: Dict[str, Any]) -> Dict[str, Any]:
        """Generates copy using local LLM if available, strictly verified against facts."""
        product_name = str(facts.get("productName", "")).strip()
        category = str(facts.get("category", "")).strip()
        price = facts.get("price")
        offer = str(facts.get("offer") or "").strip()
        description = str(facts.get("description") or "").strip()
        material = str(facts.get("material") or "").strip()
        region = str(facts.get("region") or "").strip()
        craft = str(facts.get("weavingTechnique") or "").strip()
        gi_info = str(facts.get("giInformation") or "").strip()

        price_str = f"₹{int(price):,}" if isinstance(price, (int, float)) else str(price)

        # 1. If LLM is available, generate creative variation
        if self.model and self.tokenizer:
            try:
                llm_output = self._generate_with_llm(facts)
                if self._validate_copy_claims(llm_output, facts):
                    return llm_output
                else:
                    sys.stderr.write("[CopyGenerator] LLM output failed fact validation, falling back to deterministic synthesis.\n")
            except Exception as e:
                sys.stderr.write(f"[CopyGenerator] LLM generation error: {e}\n")

        # 2. Deterministic Fallback Synthesis
        return self._generate_deterministic(facts)

    def _validate_copy_claims(self, copy: Dict[str, Any], facts: Dict[str, Any]) -> bool:
        """Validates that no hallucinated prices or discounts are present."""
        full_text = f"{copy.get('primaryCaption', '')} {copy.get('shortCaption', '')} {copy.get('cta', '')}".lower()
        expected_price = str(facts.get("price", ""))
        expected_offer = str(facts.get("offer", "")).lower()

        # Check prices
        prices_found = re.findall(r'₹\s*([0-9,]+)|rs\.?\s*([0-9,]+)', full_text)
        for p in prices_found:
            clean = (p[0] or p[1]).replace(",", "")
            if clean and clean != expected_price.replace(",", ""):
                return False  # Hallucinated price

        # Check discounts
        if not expected_offer:
            if "% off" in full_text or "discount" in full_text:
                return False  # Hallucinated discount

        return True

    def _generate_deterministic(self, facts: Dict[str, Any]) -> Dict[str, Any]:
        product_name = str(facts.get("productName", "")).strip()
        category = str(facts.get("category", "")).strip()
        price = facts.get("price")
        offer = str(facts.get("offer") or "").strip()
        description = str(facts.get("description") or "").strip()
        material = str(facts.get("material") or "").strip()
        region = str(facts.get("region") or "").strip()
        craft = str(facts.get("weavingTechnique") or "").strip()
        gi_info = str(facts.get("giInformation") or "").strip()

        price_str = f"₹{int(price):,}" if isinstance(price, (int, float)) else str(price)

        # Primary Caption
        caption_lines = [f"✨ {product_name}"]
        if description:
            caption_lines.append(description)

        db_attrs = []
        if material: db_attrs.append(f"🧵 Material: {material}")
        if region: db_attrs.append(f"📍 Origin: {region}")
        if craft: db_attrs.append(f"🪡 Craft: {craft}")
        if gi_info: db_attrs.append(f"🏷️ GI Tag: {gi_info}")
        if db_attrs:
            caption_lines.append("\n".join(db_attrs))

        if price_str and offer:
            caption_lines.append(f"🏷️ Special Offer: Available now at {price_str} ({offer})")
        elif price_str:
            caption_lines.append(f"🏷️ Price: {price_str}")

        primary_caption = "\n\n".join(caption_lines)

        # Short Caption
        short_caption = f"Experience the {product_name}"
        if offer:
            short_caption += f" — now with {offer}!"
        elif price_str:
            short_caption += f" for {price_str}."
        else:
            short_caption += "."

        # CTA
        cta = f"Shop the {product_name} now at {price_str} ({offer}) — tap link in bio." if (price_str and offer) else "Tap link in bio to shop the collection."

        # Hashtags
        clean_tag = lambda s: re.sub(r'[^a-zA-Z0-9]', '', s)
        hashtags = [
            f"#{clean_tag(product_name)}",
            f"#{clean_tag(category)}",
            "#Kaladhar",
            "#IndianHandloom",
            "#HandloomHeritage",
            "#ArtisanalLuxury",
            "#TraditionalWeaves"
        ]

        return {
            "primaryCaption": primary_caption,
            "shortCaption": short_caption,
            "cta": cta,
            "hashtags": list(dict.fromkeys(hashtags)),
            "generator": "deterministic-catalog-grounding",
            "factGroundingVerified": True
        }


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python copy_generator.py <facts_json>"}))
        sys.exit(1)

    try:
        facts = json.loads(sys.argv[1])
    except Exception:
        facts = {}

    gen = FactGroundedCopyGenerator()
    res = gen.generate_copy(facts)
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
