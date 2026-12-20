"""Meta Graph API Facebook Page Reels publishing service (3-phase: start -> rupload -> finish)."""
from __future__ import annotations
import os
from typing import Optional
import requests

FB_GRAPH_BASE_URL = os.getenv("FB_GRAPH_BASE_URL", os.getenv("IG_GRAPH_BASE_URL", "https://graph.facebook.com/v21.0")).rstrip("/")


def publish_to_facebook_reel(
    page_id: str,
    page_access_token: str,
    description: str,
    title: str = "",
    video_url: Optional[str] = None,
    local_file_path: Optional[str] = None,
    is_ai_generated: bool = True,
) -> dict:
    """Publishes a vertical 9:16 Reel to a Facebook Page using the official 3-step video_reels API."""
    if not video_url and (not local_file_path or not os.path.exists(local_file_path)):
        raise RuntimeError("Facebook Reels paylaşımı için video_url veya yerel MP4 dosyası gerekli.")

    reels_endpoint = f"{FB_GRAPH_BASE_URL}/{page_id}/video_reels"

    # 1. Start upload session
    start_res = requests.post(
        reels_endpoint,
        data={"upload_phase": "start", "access_token": page_access_token},
        timeout=30,
    ).json()
    video_id = start_res.get("video_id")
    upload_url = start_res.get("upload_url")
    if not video_id or not upload_url:
        raise RuntimeError(f"FB Reels oturum başlatma hatası: {start_res}")

    # 2. Upload video to rupload.facebook.com (hosted file_url preferred, local binary fallback)
    uploaded = False
    last_up_err = None
    if video_url:
        try:
            up_res = requests.post(
                upload_url,
                headers={
                    "Authorization": f"OAuth {page_access_token}",
                    "file_url": video_url,
                },
                timeout=180,
            ).json()
            if up_res.get("success") is True:
                uploaded = True
            else:
                last_up_err = up_res
        except Exception as e:
            last_up_err = str(e)

    if not uploaded and local_file_path and os.path.exists(local_file_path):
        file_size = os.path.getsize(local_file_path)
        with open(local_file_path, "rb") as f:
            up_res = requests.post(
                upload_url,
                headers={
                    "Authorization": f"OAuth {page_access_token}",
                    "offset": "0",
                    "file_size": str(file_size),
                },
                data=f,
                timeout=300,
            ).json()
        if up_res.get("success") is True:
            uploaded = True
        else:
            last_up_err = up_res

    if not uploaded:
        raise RuntimeError(f"FB Reels video yükleme hatası: {last_up_err}")

    # 3. Finish & Publish Reel (graceful retry without is_ai_generated if Graph version rejects the param)
    finish_data = {
        "upload_phase": "finish",
        "video_id": str(video_id),
        "video_state": "PUBLISHED",
        "description": (description or title)[:2200],
        "access_token": page_access_token,
    }
    if title:
        finish_data["title"] = title[:255]
    if is_ai_generated:
        finish_data["is_ai_generated"] = "true"

    fin_res = requests.post(reels_endpoint, data=finish_data, timeout=60).json()
    if not fin_res.get("success") and is_ai_generated:
        err_obj = fin_res.get("error") or {}
        err_msg = str(err_obj.get("message") or fin_res).lower()
        if "is_ai_generated" in err_msg or err_obj.get("code") == 100:
            finish_data.pop("is_ai_generated", None)
            fin_res = requests.post(reels_endpoint, data=finish_data, timeout=60).json()
            if fin_res.get("success") and fin_res.get("post_id"):
                try:
                    requests.post(
                        f"{FB_GRAPH_BASE_URL}/{fin_res['post_id']}",
                        data={"is_ai_generated": "true", "access_token": page_access_token},
                        timeout=15,
                    )
                except Exception:
                    pass

    if not fin_res.get("success"):
        raise RuntimeError(f"FB Reels yayınlama hatası: {fin_res}")

    # 4. Permalink (best-effort)
    permalink = f"https://www.facebook.com/reel/{video_id}/"
    try:
        meta = requests.get(
            f"{FB_GRAPH_BASE_URL}/{video_id}",
            params={"fields": "permalink_url", "access_token": page_access_token},
            timeout=15,
        ).json()
        p_url = meta.get("permalink_url")
        if p_url:
            permalink = p_url if p_url.startswith("http") else f"https://www.facebook.com{p_url}"
    except Exception:
        pass

    return {
        "platform": "FB",
        "status": "Yayında",
        "video_id": str(video_id),
        "post_id": str(fin_res.get("post_id") or ""),
        "url": permalink,
    }
