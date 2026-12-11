# -*- coding: utf-8 -*-
# data/styles.json → data/styles.js (fetch가 막힐 때 쓰는 폴백) 생성
import json, os

SRC = "data/styles.json"
DST = "data/styles.js"
HEADER = "/* AI Atelier 화풍 도감 데이터 폴백 — data/styles.json 에서 자동 생성 */\n"

d = json.load(open(SRC, encoding="utf-8"))
missing = [s["image"] for s in d["styles"] if s.get("image") and not os.path.exists(s["image"])]
if missing:
    print("⚠️  이미지 없음:", ", ".join(missing))

js = HEADER + "window.ATELIER_STYLES = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(DST, "w", encoding="utf-8").write(js)
print("화풍 %d종 · %s %d bytes" % (len(d["styles"]), DST, os.path.getsize(DST)))
