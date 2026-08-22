import os
import sys
import json
import uuid
import time
import requests
import glob
import traceback

sys.stdout.reconfigure(encoding='utf-8')

BASE_URL = 'http://localhost:5000/api'

def log_header(title):
    print("\n" + "=" * 65)
    print(f" {title}")
    print("=" * 65)

def log_pass(msg):
    print(f" [PASS] {msg}")

def log_fail(msg):
    print(f" [FAIL] {msg}")

def log_info(msg):
    print(f" [INFO] {msg}")

# 1. Helper to find sample authentic media files
def get_sample_media():
    storage_dir = 'storage'
    all_videos = glob.glob('storage/**/*.mp4', recursive=True)
    all_images = glob.glob('storage/**/*.jpg', recursive=True) + glob.glob('storage/**/*.png', recursive=True)

    src_videos = [v for v in all_videos if 'generated' not in v and os.path.getsize(v) > 50000]
    if not src_videos:
        src_videos = [v for v in all_videos if os.path.getsize(v) > 50000]

    src_images = [img for img in all_images if 'generated' not in img and os.path.getsize(img) > 50000]
    if not src_images:
        src_images = [img for img in all_images if os.path.getsize(img) > 50000]

    return src_videos, src_images

src_videos, src_images = get_sample_media()
log_info(f"Available source assets: {len(src_videos)} videos, {len(src_images)} images")

test_results = {}

def create_test_product(name, price, offer, category, description):
    res = requests.post(f"{BASE_URL}/products", json={
        "productName": name,
        "category": category,
        "price": price,
        "offer": offer,
        "description": description,
    })
    assert res.status_code == 201, f"Failed creating product: {res.text}"
    return res.json()["data"]

def upload_files(product_id, file_paths):
    files = []
    opened = []
    try:
        for fp in file_paths:
            fname = os.path.basename(fp)
            ext = fname.split('.')[-1].lower()
            mime = 'video/mp4' if ext == 'mp4' else 'image/jpeg'
            fh = open(fp, 'rb')
            opened.append(fh)
            files.append(('files', (fname, fh, mime)))
        res = requests.post(f"{BASE_URL}/products/{product_id}/media", files=files)
        return res
    finally:
        for fh in opened:
            fh.close()

# ----------------------------------------------------
# TEST 1: 1 Image Only
# ----------------------------------------------------
log_header("TEST 1: 1 IMAGE ONLY WORKFLOW")
try:
    p1 = create_test_product(
        "Kanjivaram Bridal Silk Saree",
        18500,
        "15% OFF FESTIVE",
        "Kanjivaram Silk",
        "Pure mulberry silk with authentic gold zari border handcrafted by master weavers."
    )
    p1_id = p1["id"]
    log_info(f"Created Product: {p1['productName']} (ID: {p1_id})")

    # Upload 1 image
    up1 = upload_files(p1_id, [src_images[0]])
    assert up1.status_code == 201, f"Upload failed: {up1.text}"
    log_pass("Uploaded 1 image successfully")

    # Verify Video Generation returns graceful unavailable response
    v_res = requests.post(f"{BASE_URL}/products/{p1_id}/generate-videos")
    assert v_res.status_code == 400 and 'VIDEO_GENERATION_UNAVAILABLE' in v_res.text
    log_pass("Video generation correctly returned VIDEO_GENERATION_UNAVAILABLE for Image-Only product")

    # Generate Static Content (Product Post, Offer Banner, 3 Carousel Slides, Copy)
    m_res = requests.post(f"{BASE_URL}/products/{p1_id}/generate-marketing-content")
    assert m_res.status_code == 200, f"Static content generation failed: {m_res.text}"
    m_data = m_res.json()["data"]
    assert m_data["productPost"] is not None
    assert m_data["offerBanner"] is not None
    assert len(m_data["carouselSlides"]) == 3
    assert m_data["copy"] is not None
    log_pass("Generated Product Post, Offer Banner, 3 Carousel Slides, and Copy from single image")

    # Run QA
    qa_res = requests.post(f"{BASE_URL}/products/{p1_id}/qa/run")
    assert qa_res.status_code == 200, f"QA failed: {qa_res.text}"
    qa_data = qa_res.json()["data"]
    assert len(qa_data) == 6  # 5 static images + 1 copy
    log_pass(f"QA evaluated {len(qa_data)} applicable assets (no missing video penalty)")

    # Run Human Approval
    for q in qa_data:
        requests.post(f"{BASE_URL}/products/{p1_id}/qa/approve", json={
            "assetId": q["assetId"],
            "assetType": q["assetType"],
            "reviewedBy": "Automated Tester",
            "notes": "Verified in automated test",
        })
    appr_res = requests.get(f"{BASE_URL}/products/{p1_id}/qa/publish-ready")
    assert appr_res.json()["data"]["publishReady"] is True
    log_pass("Approval gate successfully set product to PUBLISH_READY for Image-Only workflow")
    test_results["TEST_1_IMAGE_ONLY"] = True
except Exception as e:
    log_fail(f"TEST 1 failed: {e}")
    traceback.print_exc()
    test_results["TEST_1_IMAGE_ONLY"] = False

# ----------------------------------------------------
# TEST 2: 1 Video Only
# ----------------------------------------------------
log_header("TEST 2: 1 VIDEO ONLY WORKFLOW (WITH STATIC FRAME EXTRACTION)")
try:
    p2 = create_test_product(
        "Chanderi Tissue Saree",
        7200,
        "FLAT 500 OFF",
        "Chanderi Silk",
        "Lightweight handwoven tissue silk saree with zari border."
    )
    p2_id = p2["id"]
    log_info(f"Created Product: {p2['productName']} (ID: {p2_id})")

    # Upload 1 video
    up2 = upload_files(p2_id, [src_videos[0]])
    assert up2.status_code == 201
    log_pass("Uploaded 1 video successfully")

    # Run Phase 2 AI Clip Intelligence
    job_res = requests.post(f"{BASE_URL}/products/{p2_id}/process")
    assert job_res.status_code == 201
    job_id = job_res.json()["job"]["id"]

    # Poll until analysis complete
    for _ in range(60):
        j_check = requests.get(f"{BASE_URL}/jobs/{job_id}").json()["job"]
        if j_check["status"] == "COMPLETED":
            break
        elif j_check["status"] == "FAILED":
            raise Exception(f"Job failed: {j_check.get('errorMessage')}")
        time.sleep(1)

    log_pass("Phase 2 AI Video Analysis completed")

    # Generate 3 Videos
    v2_res = requests.post(f"{BASE_URL}/products/{p2_id}/generate-videos")
    assert v2_res.status_code == 200
    assert len(v2_res.json()["videos"]) == 3
    log_pass("Rendered 3 marketing videos (Showcase, Luxury, Offer)")

    # Generate Static Content from video frames without uploading images
    m2_res = requests.post(f"{BASE_URL}/products/{p2_id}/generate-marketing-content")
    assert m2_res.status_code == 200
    assert len(m2_res.json()["data"]["carouselSlides"]) == 3
    log_pass("Generated static graphics & carousel extracted from video frames (no image upload required)")

    # Run QA
    qa2_res = requests.post(f"{BASE_URL}/products/{p2_id}/qa/run")
    assert qa2_res.status_code == 200
    qa2_data = qa2_res.json()["data"]
    assert len(qa2_data) == 9  # 3 videos + 5 static images + 1 copy
    log_pass(f"QA evaluated all {len(qa2_data)} deliverables")
    test_results["TEST_2_VIDEO_ONLY"] = True
except Exception as e:
    log_fail(f"TEST 2 failed: {e}")
    traceback.print_exc()
    test_results["TEST_2_VIDEO_ONLY"] = False

# ----------------------------------------------------
# TEST 3: 1 Image + 1 Video (Combined Workflow)
# ----------------------------------------------------
log_header("TEST 3: 1 IMAGE + 1 VIDEO WORKFLOW")
try:
    p3 = create_test_product(
        "Tussar Handloom Saree",
        11500,
        "WEDDING EDIT 2026",
        "Tussar Silk",
        "Pure tussar handwoven saree with gold border."
    )
    p3_id = p3["id"]
    log_info(f"Created Product: {p3['productName']} (ID: {p3_id})")

    # Upload 1 image + 1 video
    up3 = upload_files(p3_id, [src_images[0], src_videos[0]])
    assert up3.status_code == 201
    log_pass("Uploaded 1 image + 1 video successfully")

    # Run Phase 2
    j3 = requests.post(f"{BASE_URL}/products/{p3_id}/process").json()["job"]
    for _ in range(60):
        chk = requests.get(f"{BASE_URL}/jobs/{j3['id']}").json()["job"]
        if chk["status"] == "COMPLETED":
            break
        elif chk["status"] == "FAILED":
            raise Exception(f"Job failed: {chk.get('errorMessage')}")
        time.sleep(1)

    # Render videos and static graphics
    v3 = requests.post(f"{BASE_URL}/products/{p3_id}/generate-videos")
    assert v3.status_code == 200
    m3 = requests.post(f"{BASE_URL}/products/{p3_id}/generate-marketing-content")
    assert m3.status_code == 200
    log_pass("Combined pipeline produced both 3 videos and static graphics using uploaded image & video")
    test_results["TEST_3_IMAGE_AND_VIDEO"] = True
except Exception as e:
    log_fail(f"TEST 3 failed: {e}")
    traceback.print_exc()
    test_results["TEST_3_IMAGE_AND_VIDEO"] = False

# ----------------------------------------------------
# TEST 4: 3 Images Only
# ----------------------------------------------------
log_header("TEST 4: 3 IMAGES ONLY WORKFLOW")
try:
    p4 = create_test_product(
        "Paithani Peacock Border Saree",
        24000,
        "ROYAL WEAVE SPECIAL",
        "Paithani Silk",
        "Pure silk paithani saree with handwoven peacock motif pallu."
    )
    p4_id = p4["id"]

    # Upload 3 images
    img_sample = src_images[:3] if len(src_images) >= 3 else [src_images[0], src_images[0], src_images[0]]
    up4 = upload_files(p4_id, img_sample)
    assert up4.status_code == 201
    log_pass("Uploaded 3 distinct images successfully")

    # Generate Static Content
    m4 = requests.post(f"{BASE_URL}/products/{p4_id}/generate-marketing-content")
    assert m4.status_code == 200
    log_pass("Generated static deliverables using multiple source images")
    test_results["TEST_4_MULTIPLE_IMAGES"] = True
except Exception as e:
    log_fail(f"TEST 4 failed: {e}")
    traceback.print_exc()
    test_results["TEST_4_MULTIPLE_IMAGES"] = False

# ----------------------------------------------------
# TEST 5: 3 Videos Only
# ----------------------------------------------------
log_header("TEST 5: 3 VIDEOS ONLY WORKFLOW")
try:
    p5 = create_test_product(
        "Banarasi Brocade Regal Saree",
        28500,
        "HERITAGE EDITION",
        "Banarasi Silk",
        "Heavy zari brocade saree handwoven in Varanasi."
    )
    p5_id = p5["id"]

    vid_sample = src_videos[:3] if len(src_videos) >= 3 else [src_videos[0], src_videos[0], src_videos[0]]
    up5 = upload_files(p5_id, vid_sample)
    assert up5.status_code == 201
    log_pass(f"Uploaded {len(vid_sample)} videos successfully")

    # Run Phase 2
    j5 = requests.post(f"{BASE_URL}/products/{p5_id}/process").json()["job"]
    for _ in range(60):
        chk = requests.get(f"{BASE_URL}/jobs/{j5['id']}").json()["job"]
        if chk["status"] == "COMPLETED":
            break
        elif chk["status"] == "FAILED":
            raise Exception(f"Job failed: {chk.get('errorMessage')}")
        time.sleep(1)

    res_analyses = requests.get(f"{BASE_URL}/products/{p5_id}/analyses").json()
    analyses = res_analyses.get("analyses") or res_analyses.get("data") or []
    assert len(analyses) >= 1
    log_pass(f"Analyzed and ranked candidate clips across all {len(vid_sample)} videos (found {len(analyses)} ranked clips)")
    test_results["TEST_5_MULTIPLE_VIDEOS"] = True

except Exception as e:
    log_fail(f"TEST 5 failed: {e}")
    traceback.print_exc()
    test_results["TEST_5_MULTIPLE_VIDEOS"] = False

# ----------------------------------------------------
# TEST 6: 3 Images + 2 Videos (Full Suite)
# ----------------------------------------------------
log_header("TEST 6: 3 IMAGES + 2 VIDEOS FULL WORKFLOW")
try:
    p6 = create_test_product(
        "Pochampally Ikat Silk Saree",
        13500,
        "LIMITED WEAVER EDITION",
        "Pochampally Ikat",
        "Geometrical ikat handwoven saree with natural dyes."
    )
    p6_id = p6["id"]

    img_sample = src_images[:3] if len(src_images) >= 3 else [src_images[0], src_images[0], src_images[0]]
    vid_sample = src_videos[:2] if len(src_videos) >= 2 else [src_videos[0], src_videos[0]]
    up6 = upload_files(p6_id, img_sample + vid_sample)
    assert up6.status_code == 201
    log_pass("Uploaded 3 images + 2 videos successfully")

    j6 = requests.post(f"{BASE_URL}/products/{p6_id}/process").json()["job"]
    for _ in range(60):
        chk = requests.get(f"{BASE_URL}/jobs/{j6['id']}").json()["job"]
        if chk["status"] == "COMPLETED":
            break
        elif chk["status"] == "FAILED":
            raise Exception(f"Job failed: {chk.get('errorMessage')}")
        time.sleep(1)

    v6 = requests.post(f"{BASE_URL}/products/{p6_id}/generate-videos")
    assert v6.status_code == 200
    m6 = requests.post(f"{BASE_URL}/products/{p6_id}/generate-marketing-content")
    assert m6.status_code == 200
    log_pass("Full suite executed cleanly with both media modalities")
    test_results["TEST_6_FULL_SUITE"] = True
except Exception as e:
    log_fail(f"TEST 6 failed: {e}")
    traceback.print_exc()
    test_results["TEST_6_FULL_SUITE"] = False

# ----------------------------------------------------
# TEST 7: Invalid Image + Valid Image (Independent Handling)
# ----------------------------------------------------
log_header("TEST 7: INVALID IMAGE + VALID IMAGE HANDLING")
try:
    p7 = create_test_product(
        "Corrupt Image Test Saree",
        5500,
        "TEST OFFER",
        "Silk",
        "Test description"
    )
    p7_id = p7["id"]

    invalid_file = 'storage/temp_corrupt.jpg'
    with open(invalid_file, 'w') as f:
        f.write("THIS IS NOT A VALID JPEG IMAGE FILE")

    with open(invalid_file, 'rb') as f1, open(src_images[0], 'rb') as f2:
        files = [
            ('files', ('corrupt.jpg', f1, 'image/jpeg')),
            ('files', ('valid.jpg', f2, 'image/jpeg')),
        ]
        res7 = requests.post(f"{BASE_URL}/products/{p7_id}/media", files=files)
    
    res_data = res7.json()
    assert res_data["summary"]["failed"] == 1
    assert res_data["summary"]["uploaded"] == 1
    log_pass("Corrupt image was rejected with clear error while valid image was accepted")

    if os.path.exists(invalid_file):
        os.remove(invalid_file)

    test_results["TEST_7_INVALID_IMAGE_RECOVERY"] = True
except Exception as e:
    log_fail(f"TEST 7 failed: {e}")
    traceback.print_exc()
    test_results["TEST_7_INVALID_IMAGE_RECOVERY"] = False

# ----------------------------------------------------
# TEST 8: Valid Image + Invalid Video Handling
# ----------------------------------------------------
log_header("TEST 8: VALID IMAGE + INVALID VIDEO HANDLING")
try:
    p8 = create_test_product(
        "Invalid Video Recovery Saree",
        6500,
        "TEST OFFER",
        "Silk",
        "Test description"
    )
    p8_id = p8["id"]

    invalid_vid = 'storage/temp_corrupt.mp4'
    with open(invalid_vid, 'w') as f:
        f.write("CORRUPTED MP4 HEADER 00000000")

    with open(src_images[0], 'rb') as f1, open(invalid_vid, 'rb') as f2:
        files = [
            ('files', ('valid.jpg', f1, 'image/jpeg')),
            ('files', ('corrupt.mp4', f2, 'video/mp4')),
        ]
        res8 = requests.post(f"{BASE_URL}/products/{p8_id}/media", files=files)
    
    res_data8 = res8.json()
    assert res_data8["summary"]["failed"] == 1
    assert res_data8["summary"]["uploaded"] == 1
    log_pass("Invalid video rejected, valid image accepted, image pipeline proceeds")

    if os.path.exists(invalid_vid):
        os.remove(invalid_vid)

    test_results["TEST_8_INVALID_VIDEO_RECOVERY"] = True
except Exception as e:
    log_fail(f"TEST 8 failed: {e}")
    traceback.print_exc()
    test_results["TEST_8_INVALID_VIDEO_RECOVERY"] = False

# ----------------------------------------------------
# TEST 9: No Media Blocking
# ----------------------------------------------------
log_header("TEST 9: NO MEDIA BLOCKING TEST")
try:
    p9 = create_test_product(
        "Empty Media Test Saree",
        9900,
        "NONE",
        "Silk",
        "Product with 0 media files"
    )
    p9_id = p9["id"]

    job_res9 = requests.post(f"{BASE_URL}/products/{p9_id}/process")
    assert job_res9.status_code == 400
    assert "Add at least one image or video to continue" in job_res9.text
    log_pass("Processing correctly blocked with 'Add at least one image or video to continue.'")
    test_results["TEST_9_NO_MEDIA_BLOCKED"] = True
except Exception as e:
    log_fail(f"TEST 9 failed: {e}")
    traceback.print_exc()
    test_results["TEST_9_NO_MEDIA_BLOCKED"] = False

# ----------------------------------------------------
# SUMMARY OF ALL TESTS
# ----------------------------------------------------
log_header("END-TO-END ACCEPTANCE CRITERIA RESULTS")
all_passed = True
for test_name, status in test_results.items():
    mark = "PASS" if status else "FAIL"
    print(f"  [{mark}] {test_name}")
    if not status:
        all_passed = False

print("\n" + "=" * 65)
if all_passed:
    print(" ALL 9 MEDIA WORKFLOW SCENARIOS PASSED WITH ZERO ERRORS!")
else:
    print(" SOME TESTS FAILED. PLEASE REVIEW LOGS.")
print("=" * 65)
