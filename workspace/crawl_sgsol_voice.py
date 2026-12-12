import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Referer": "https://wiki.biligame.com/sgsol/",
    "Accept-Language": "zh-CN,zh;q=0.9",
}

AUDIO_URL_RE = re.compile(
    r"""(?:https?:)?//[^\s"'<>\\]+?\.(?:mp3|ogg|wav|m4a)(?:\?[^\s"'<>\\]*)?""",
    re.IGNORECASE,
)
FILE_NAME_RE = re.compile(
    r"""(?:File:|文件:)?([^\s|{}\[\]"'<>\\/=]+\.(?:mp3|ogg|wav|m4a))""",
    re.IGNORECASE,
)


def fetch_bytes(url: str, timeout: int = 20) -> bytes:
    if url.startswith("//"):
        url = "https:" + url
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def fetch_text(url: str, timeout: int = 20) -> str:
    return fetch_bytes(url, timeout=timeout).decode("utf-8", errors="replace")


def sanitize_filename(name: str, max_len: int = 80) -> str:
    name = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", name).strip(" ._")
    return (name[:max_len] or "voice").strip(" ._")


def strip_html(fragment: str) -> str:
    text = re.sub(r"<br\s*/?>", " / ", fragment, flags=re.I)
    text = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", "", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_audio_url(u: str) -> str:
    u = html.unescape(u).strip()
    if u.startswith("//"):
        u = "https:" + u
    return u


def resolve_wiki_files(api_base: str, filenames: list[str]) -> dict[str, str]:
    """通过 MediaWiki imageinfo 接口把 File:xxx.mp3 解析为真实 CDN 下载地址。"""
    resolved: dict[str, str] = {}
    unique = list(dict.fromkeys(filenames))
    batch_size = 30
    for i in range(0, len(unique), batch_size):
        batch = unique[i : i + batch_size]
        titles = "|".join(f"File:{fn}" for fn in batch)
        qs = urllib.parse.urlencode(
            {
                "action": "query",
                "titles": titles,
                "prop": "imageinfo",
                "iiprop": "url",
                "format": "json",
            }
        )
        try:
            data = json.loads(fetch_text(f"{api_base}?{qs}"))
            pages = data.get("query", {}).get("pages", {})
            for page in pages.values():
                title = page.get("title", "")
                info = page.get("imageinfo") or []
                if info and info[0].get("url"):
                    short = title.split(":", 1)[-1]
                    resolved[short] = info[0]["url"]
        except Exception as e:
            print(f"[警告] 解析媒体文件批次失败: {e}")
    return resolved


def parse_page(page_url: str):
    parsed = urllib.parse.urlparse(page_url)
    path_parts = [p for p in parsed.path.split("/") if p]
    if len(path_parts) < 2:
        raise ValueError(f"无法从 URL 提取 wiki 名和词条名: {page_url}")

    wiki_prefix = path_parts[0]  # sgsol
    page_title = urllib.parse.unquote("/".join(path_parts[1:]))
    api_base = f"{parsed.scheme}://{parsed.netloc}/{wiki_prefix}/api.php"

    rendered_html = ""
    wikitext = ""

    # 1. 优先走 MediaWiki API（同时拿渲染后的 HTML 和原始 Wikitext）
    qs = urllib.parse.urlencode(
        {
            "action": "parse",
            "page": page_title,
            "prop": "text|wikitext",
            "format": "json",
        }
    )
    try:
        api_json = json.loads(fetch_text(f"{api_base}?{qs}"))
        parse_obj = api_json.get("parse", {})
        rendered_html = parse_obj.get("text", {}).get("*", "")
        wikitext = parse_obj.get("wikitext", {}).get("*", "")
    except Exception as e:
        print(f"[提示] MediaWiki API 请求失败，回退直接抓取 HTML: {e}")

    # 2. 回退：直接抓取页面 HTML
    if not rendered_html:
        rendered_html = fetch_text(page_url)

    return page_title, api_base, rendered_html, wikitext


def extract_voice_entries(rendered_html: str, wikitext: str, api_base: str):
    entries = []
    seen_urls = set()

    # 方法 A：按表格行 <tr> 提取「台词文本 + 对应音频 URL」
    for tr in re.findall(r"<tr\b[^>]*>([\s\S]*?)</tr>", rendered_html, flags=re.I):
        urls = [normalize_audio_url(u) for u in AUDIO_URL_RE.findall(tr)]
        urls = list(dict.fromkeys(urls))
        if not urls:
            continue
        cells = [strip_html(c) for c in re.findall(r"<t[hd]\b[^>]*>([\s\S]*?)</t[hd]>", tr, flags=re.I)]
        cells = [c for c in cells if c]
        text_summary = " | ".join(cells)
        for u in urls:
            if u not in seen_urls:
                seen_urls.add(u)
                entries.append({"text": text_summary, "url": u, "source": "table"})

    # 方法 B：补漏页面中散落在表格外的音频 URL（如 <audio> / data-src）
    for raw_u in AUDIO_URL_RE.findall(rendered_html):
        u = normalize_audio_url(raw_u)
        if u not in seen_urls:
            seen_urls.add(u)
            entries.append({"text": "", "url": u, "source": "html_fallback"})

    # 方法 C：如果 HTML 里藏在模板/JS 中，从 Wikitext 提取音频文件名并用 API 解析真实地址
    if wikitext:
        wt_files = FILE_NAME_RE.findall(wikitext)
        if wt_files:
            resolved = resolve_wiki_files(api_base, wt_files)
            wt_lines = wikitext.splitlines()
            for fn, real_url in resolved.items():
                real_url = normalize_audio_url(real_url)
                if real_url in seen_urls:
                    continue
                # 找包含该文件名的 wikitext 行作为台词参考
                ctx = ""
                for line in wt_lines:
                    if fn in line:
                        ctx = re.sub(r"[\[\]{}|]+", " ", line).strip()
                        break
                seen_urls.add(real_url)
                entries.append({"text": ctx, "url": real_url, "source": "wikitext"})

    return entries


def main():
    if len(sys.argv) < 2:
        print('用法: python crawl_sgsol_voice.py "https://wiki.biligame.com/sgsol/%E8%B0%8B%E5%A7%9C%E7%BB%B4"')
        sys.exit(1)

    url = sys.argv[1]
    page_title, api_base, rendered_html, wikitext = parse_page(url)
    out_dir = Path(f"wiki_voice_{sanitize_filename(page_title)}")
    audio_dir = out_dir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    print(f"[信息] 目标词条: {page_title}")
    entries = extract_voice_entries(rendered_html, wikitext, api_base)

    # 始终保存一份 wikitext 台词参考；若没抓到音频则导出调试文件方便定位页面结构
    if wikitext:
        (out_dir / "raw_wikitext.txt").write_text(wikitext, encoding="utf-8")

    if not entries:
        (out_dir / "debug_page.html").write_text(rendered_html, encoding="utf-8")
        print(f"[提示] 未自动匹配到音频链接，已保存调试文件到 {out_dir}\\debug_page.html 和 raw_wikitext.txt")
        sys.exit(0)

    print(f"[信息] 共提取到 {len(entries)} 条语音记录，开始下载音频...")

    results = []
    for idx, item in enumerate(entries, 1):
        audio_url = item["url"]
        ext = os.path.splitext(urllib.parse.urlparse(audio_url).path)[1] or ".mp3"
        orig_stem = urllib.parse.unquote(Path(urllib.parse.urlparse(audio_url).path).stem)
        label = item["text"][:36] if item["text"] else orig_stem
        fname = f"{idx:02d}_{sanitize_filename(label)}{ext}"
        save_path = audio_dir / fname

        status = "ok"
        try:
            data = fetch_bytes(audio_url)
            save_path.write_bytes(data)
            print(f"  [{idx:02d}/{len(entries)}] 已下载: {fname} ({len(data)} bytes)")
        except Exception as e:
            status = f"error: {e}"
            print(f"  [{idx:02d}/{len(entries)}] 下载失败: {audio_url} -> {e}")

        results.append(
            {
                "index": idx,
                "file": fname,
                "text": item["text"],
                "url": audio_url,
                "source": item["source"],
                "status": status,
            }
        )
        time.sleep(0.25)

    # 输出 JSON 与可读 TXT
    (out_dir / "voices.json").write_text(
        json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    txt_lines = []
    for r in results:
        txt_lines.append(f"[{r['index']:02d}] {r['file']}")
        if r["text"]:
            txt_lines.append(f"  台词/说明: {r['text']}")
        txt_lines.append(f"  音频链接: {r['url']}")
        txt_lines.append("")
    (out_dir / "台词清单.txt").write_text("\n".join(txt_lines), encoding="utf-8")

    print(f"\n[完成] 台词清单与音频已保存到: {out_dir.resolve()}")


if __name__ == "__main__":
    main()