#!/usr/bin/env python3
"""Rebuild standalone index.html from src/katove_store.template.html, src/products_data.json, and src/assets/."""
import base64, json, os

BASE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(BASE, "assets")

def to_data_uri(path, mime):
    with open(path, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode("ascii")

def resolve_asset(rel_path):
    idx = rel_path.find("assets/")
    if idx != -1:
        return os.path.join(BASE, rel_path[idx:])
    return os.path.join(BASE, rel_path)

products = json.load(open(os.path.join(BASE, "products_data.json"), encoding="utf-8"))
for p in products:
    if p.get("images"):
        p["images"] = [to_data_uri(resolve_asset(ip), "image/webp") for ip in p["images"] if os.path.exists(resolve_asset(ip))]
        if p["images"]:
            p["image"] = p["images"][0]
    elif p.get("image") and os.path.exists(resolve_asset(p["image"])):
        p["image"] = to_data_uri(resolve_asset(p["image"]), "image/webp")
    if p.get("arImage") and os.path.exists(resolve_asset(p["arImage"])):
        p["arImage"] = to_data_uri(resolve_asset(p["arImage"]), "image/webp")

html = open(os.path.join(BASE, "katove_store.template.html"), encoding="utf-8").read()
mapping = {
    "__KATOVE_LOGO_SRC__": os.path.join(ASSETS, "katove_logo.webp"),
    "__TBC_LOGO_SRC__": os.path.join(ASSETS, "tbc_logo.webp"),
    "__BOG_LOGO_SRC__": os.path.join(ASSETS, "bog_logo.webp"),
    "__HERO_VIDEO_SRC__": os.path.join(ASSETS, "katove_hero_loop.mp4"),
    "__HERO_POSTER_SRC__": os.path.join(ASSETS, "katove_hero_poster.jpg"),
    "__AR_FACE_SRC__": os.path.join(ASSETS, "ar_model_face.webp"),
    "__AR_WRIST_SRC__": os.path.join(ASSETS, "ar_model_wrist.webp"),
    "__AR_WRIST_WATCH_SRC__": os.path.join(ASSETS, "ar_model_wrist_watch.webp"),
    "__AR_FACE_GLASSES_SRC__": os.path.join(ASSETS, "ar_model_face_glasses.webp"),
    "__CAT_WATCHES_SRC__": os.path.join(ASSETS, "cat_watches.webp"),
    "__CAT_HANDBAGS_SRC__": os.path.join(ASSETS, "cat_handbags.webp"),
    "__CAT_EYEWEAR_SRC__": os.path.join(ASSETS, "cat_eyewear.webp"),
    "__CAT_FOOTWEAR_SRC__": os.path.join(ASSETS, "cat_footwear.webp"),
    "__CAT_ACCESSORIES_SRC__": os.path.join(ASSETS, "cat_accessories.webp"),
    "__CAT_TRAVEL_SRC__": os.path.join(ASSETS, "cat_travel.webp"),
}
for k, path in mapping.items():
    if k in html and os.path.exists(path):
        mime = "video/mp4" if path.endswith(".mp4") else ("image/jpeg" if path.endswith(".jpg") else "image/webp")
        html = html.replace(k, to_data_uri(path, mime))

html = html.replace("/*__KATOVE_PRODUCTS_JSON__*/[]", json.dumps(products, ensure_ascii=False))
out_file = os.path.join(os.path.dirname(BASE), "index.html")
open(out_file, "w", encoding="utf-8").write(html)
print(f"Rebuilt {out_file} successfully!")
