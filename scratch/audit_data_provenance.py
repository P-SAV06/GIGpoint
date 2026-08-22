import os
import sys
import json
import requests
from dotenv import load_dotenv

load_dotenv()

supabase_url = os.environ.get("SUPABASE_URL", "https://xgwvyyjpaubnutxmsdmr.supabase.co")
supabase_key = os.environ.get("SUPABASE_ANON_KEY", "")

headers = {
    "apikey": supabase_key,
    "Authorization": f"Bearer {supabase_key}",
    "Content-Type": "application/json"
}

def query_table(table, params=""):
    url = f"{supabase_url}/rest/v1/{table}?{params}"
    r = requests.get(url, headers=headers)
    if r.status_code == 200:
        return r.json()
    return []

print("==================================================")
print("  DATA PROVENANCE & ORPHAN AUDIT")
print("==================================================")

# 1. Select a real product with complete pipeline
products = query_table("products", "order=created_at.desc&limit=10")
target_prod = None
for p in products:
    qa = query_table("qa_runs", f"product_id=eq.{p['id']}&limit=1")
    if qa:
        target_prod = p
        break

if not target_prod and products:
    target_prod = products[0]

print(f"Target Audit Product: {target_prod['product_name']} ({target_prod['id']})")
print(f"Status: {target_prod['status']} | Price: {target_prod['price']} | Offer: {target_prod['offer']}")

# Query all child entities
p_id = target_prod["id"]
media = query_table("media", f"product_id=eq.{p_id}")
jobs = query_table("processing_jobs", f"product_id=eq.{p_id}")
analyses = query_table("clip_analyses", f"product_id=eq.{p_id}")
strategies = query_table("creative_strategies", f"product_id=eq.{p_id}")
videos = query_table("video_generations", f"product_id=eq.{p_id}")
assets = query_table("generated_marketing_assets", f"product_id=eq.{p_id}")
copies = query_table("marketing_copies", f"product_id=eq.{p_id}")
qa_runs = query_table("qa_runs", f"product_id=eq.{p_id}")
reviews = query_table("human_reviews", f"product_id=eq.{p_id}")

print(f"\n--- Entity Counts for Product {p_id} ---")
print(f"Media Items:               {len(media)}")
print(f"Processing Jobs:           {len(jobs)}")
print(f"Clip Analyses:             {len(analyses)}")
print(f"Creative Strategies:       {len(strategies)}")
print(f"Video Generations:         {len(videos)}")
print(f"Static Assets:             {len(assets)}")
print(f"Marketing Copies:          {len(copies)}")
print(f"QA Runs:                   {len(qa_runs)}")
print(f"Human Reviews:             {len(reviews)}")

# Verify Storage Files on Disk
storage_root = os.path.abspath("./storage")
broken_storage_refs = []
valid_storage_refs = []

def check_file(path_rel, desc):
    if not path_rel:
        return
    full = os.path.join(storage_root, path_rel)
    if os.path.exists(full):
        valid_storage_refs.append((desc, path_rel, os.path.getsize(full)))
    else:
        broken_storage_refs.append((desc, path_rel))

for m in media:
    check_file(m.get("storage_path"), f"Media: {m.get('filename')}")

for v in videos:
    check_file(v.get("output_storage_path"), f"Video: {v.get('strategy_type')} v{v.get('version')}")
    check_file(v.get("thumbnail_storage_path"), f"Thumb: {v.get('strategy_type')}")

for a in assets:
    check_file(a.get("storage_path"), f"Asset: {a.get('asset_type')}")

print(f"\n--- Storage File Verification ---")
print(f"Valid Storage Files on Disk: {len(valid_storage_refs)}")
print(f"Broken Storage References:   {len(broken_storage_refs)}")
if broken_storage_refs:
    for b in broken_storage_refs[:5]:
        print(f"  [BROKEN] {b[0]} -> {b[1]}")

# Check Global Orphan Records across the DB
all_media = query_table("media", "select=id,product_id")
all_analyses = query_table("clip_analyses", "select=id,product_id,media_id")
all_assets = query_table("generated_marketing_assets", "select=id,product_id")
all_qa = query_table("qa_runs", "select=id,product_id,asset_id")
all_reviews = query_table("human_reviews", "select=id,product_id,asset_id,qa_run_id")
all_prods = query_table("products", "select=id")
prod_ids = set(p["id"] for p in all_prods)

orphaned_media = [m for m in all_media if m["product_id"] not in prod_ids]
orphaned_analyses = [a for a in all_analyses if a["product_id"] not in prod_ids]
orphaned_assets = [a for a in all_assets if a["product_id"] not in prod_ids]
orphaned_qa = [q for q in all_qa if q["product_id"] not in prod_ids]
orphaned_reviews = [r for r in all_reviews if r["product_id"] not in prod_ids]

print(f"\n--- Global Database Orphan Audit ---")
print(f"Orphaned Media Records:      {len(orphaned_media)}")
print(f"Orphaned Analyses Records:   {len(orphaned_analyses)}")
print(f"Orphaned Assets Records:     {len(orphaned_assets)}")
print(f"Orphaned QA Records:         {len(orphaned_qa)}")
print(f"Orphaned Review Records:     {len(orphaned_reviews)}")
print("==================================================")
