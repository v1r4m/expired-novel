#!/usr/bin/env python3
"""한국어 위키문헌(ko.wikisource.org)에서 저작권이 만료된 소설을 txt로 받아옵니다.

출력 형식 (books/*.txt):
    제목: 운수 좋은 날
    저자: 현진건
    연도: 1924
    출처: https://ko.wikisource.org/wiki/...
    ---
    본문 ... (장 구분은 '## 장 제목' 줄)
"""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = "https://ko.wikisource.org/w/api.php"
UA = {"User-Agent": "ebook-reader-dev/0.1 (personal project)"}
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "books")

SHORT = """운수 좋은 날|B사감과 러브레터|술 권하는 사회|빈처|할멈|피고|감자|광염 소나타|광화사|붉은 산|태형|명문|
날개|종생기|지주회시|봉별기|실화|환시기|단발|동해|
동백꽃|봄봄|만무방|금 따는 콩밭|소낙비|산골 나그네|노다지|땡볕|따라지|총각과 맹꽁이|두꺼비 (김유정)|가을 (김유정)|산골|정조 (김유정)|봄과 따라지|가애자|옥수수|형|
메밀꽃 필 무렵|산 (이효석)|독백 (이효석)|향수 (이효석)|도시와 유령|장미 병들다|
물레방아|벙어리 삼룡이|꿈 (나도향)|여이발사|행랑 자식|
탈출기|해돋이|쫓기어 가는 이들|
치숙|논이야기|
지하촌|어둠|해고|원고료 이백원|
경희|
무정 (이광수 단편)|윤광호|소년의 비애|거지|모자|
B녀의 소묘|사진과 편지|그믐달 (이익상)|적빈|백금|어촌|물|잡초|결혼식|최선생|화환|심청|구두|황소와 도깨비|청춘|사위|번뇌|사생아|공장신문|채전""".replace("\n", "")
MEDIUM = "배따라기|꿈 (이광수)|눈보라|처를 때리고|낙조|무명|맥|눈을 겨우 뜰 때"
LONG = "무정|흙|태평천하|탁류|상록수|운현궁의 봄|인간문제|어머니와 딸 (강경애)|직녀성|김연실전|어머니 (나도향)|화분|벽공무한"

def api(**q):
    q.update(format="json", formatversion="2")
    for i in range(6):
        try:
            time.sleep(1.0)  # 위키문헌 서버에 부담을 주지 않도록 요청 간격 유지
            req = urllib.request.Request(API + "?" + urllib.parse.urlencode(q), headers=UA)
            return json.load(urllib.request.urlopen(req, timeout=30))
        except urllib.error.HTTPError as e:
            err = e
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (i + 1)
            time.sleep(wait)
        except Exception as e:
            err = e; time.sleep(5 * (i + 1))
    raise err

def wikitext(title):
    d = api(action="query", prop="revisions", rvprop="content", rvslots="main", titles=title, redirects="1")
    p = d["query"]["pages"][0]
    if "missing" in p: return None, title
    return p["revisions"][0]["slots"]["main"]["content"], p["title"]

def strip_templates(s):
    out, depth, i = [], 0, 0
    while i < len(s):
        if s.startswith("{{", i): depth += 1; i += 2; continue
        if s.startswith("}}", i) and depth: depth -= 1; i += 2; continue
        if depth == 0: out.append(s[i])
        i += 1
    return "".join(out)

def header_field(src, name):
    m = re.search(r"\|\s*" + name + r"\s*=\s*([^\n|]*(?:\|[^\n=]*\]\])?)", src)
    if not m: return ""
    v = m.group(1)
    v = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", v)
    return v.strip()

def clean(src):
    s = re.sub(r"<!--.*?-->", "", src, flags=re.S)
    s = re.sub(r"<ref[^>/]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\{\|.*?\|\}", "", s, flags=re.S)           # tables
    s = strip_templates(s)
    s = re.sub(r"\[\[(?:분류|Category|파일|File|그림|Image):[^\]]*\]\]", "", s)
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", s)
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"'{2,}", "", s)
    s = s.replace("&nbsp;", " ").replace("🙝🙟", "")
    lines = []
    for ln in s.split("\n"):
        t = ln.strip()
        m = re.match(r"^(=+)\s*(.*?)\s*\1$", t)
        if m:
            h = m.group(2)
            if h in ("라이선스", "저작권", "목차", "각주", "주석"): lines.append("\x00STOP"); continue
            lines.append("## " + h); continue
        if t.startswith(("__", "#", "*", ":", ";")) and not re.match(r"^[#*:;]+\s*\S", t[0:0]):
            t = t.lstrip("#*:; ").strip() if t.startswith((":", ";")) else ("" if t.startswith(("#", "*", "__")) else t)
        lines.append(t)
    # drop everything after a STOP marker
    if "\x00STOP" in lines:
        idx = lines.index("\x00STOP"); after = lines[idx+1:]
        # keep after STOP only if it contains a real heading (story sections after 목차)
        lines = lines[:idx] + [l for l in after if l != "\x00STOP"] if any(l.startswith("## ") for l in after) and idx == 0 else lines[:idx]
    text = "\n".join(lines)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text

def chapters(src, title):
    links = re.findall(r"\[\[(/[^\]|]+?)/?(?:\|([^\]]*))?\]\]", src)
    links += [(m, n) for m, n in re.findall(r"\[\[(" + re.escape(title) + r"/[^\]|]+)(?:\|([^\]]*))?\]\]", src)]
    seen, out = set(), []
    for path, name in links:
        full = (title + path.rstrip("/")) if path.startswith("/") else path
        if full in seen: continue
        seen.add(full); out.append((full, (name or full.split("/")[-1]).strip()))
    return out

def safe(name): return re.sub(r"[\\/:*?\"<>|\s]+", "_", name).strip("_")

def fetch(title, kind):
    src, real = wikitext(title)
    if src is None: return None
    author = header_field(src, "지은이") or header_field(src, "저자") or header_field(src, "author")
    year = header_field(src, "연도") or header_field(src, "year")
    display = re.sub(r"\s*\((?:[^)]*)\)$", "", header_field(src, "제목") or header_field(src, "title") or real).strip()
    chs = chapters(src, real)
    if chs:
        parts = []
        for full, name in chs:
            csrc, _ = wikitext(full)
            if not csrc: continue
            body = clean(csrc)
            body = re.sub(r"^## .*\n?", "", body) if body.startswith("## ") else body
            if len(body) > 50: parts.append(f"## {name}\n\n{body}")
            time.sleep(0.2)
        body = "\n\n".join(parts)
    else:
        body = clean(src)
    if len(body) < 1000: return None
    url = "https://ko.wikisource.org/wiki/" + urllib.parse.quote(real.replace(" ", "_"))
    head = f"제목: {display}\n저자: {author or '미상'}\n분류: {kind}\n"
    if year: head += f"연도: {year}\n"
    head += f"출처: {url}\n---\n\n"
    return safe(real + ("_" + author if author and author not in real else "")), head + body + "\n"

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    done = {l.split("\t")[0] for l in (OUT / ".fetched").read_text().splitlines()} if (OUT / ".fetched").exists() else set()
    ok = 0
    for kind, group in (("단편", SHORT), ("중편", MEDIUM), ("장편", LONG)):
        for t in [x.strip() for x in group.split("|") if x.strip()]:
            if t in done: ok += 1; continue
            try:
                r = fetch(t, kind)
            except Exception as e:
                print("ERR ", t, e); continue
            if not r: print("SKIP", t); continue
            name, txt = r
            (OUT / f"{name}.txt").write_text(txt, encoding="utf-8")
            with open(OUT / ".fetched", "a") as f: f.write(f"{t}\t{name}\n")
            ok += 1; print(f"OK   {t} ({len(txt):,}자)", flush=True)
            time.sleep(0.2)
    print("total", ok)

if __name__ == "__main__":
    main()
