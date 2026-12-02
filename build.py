#!/usr/bin/env python3
"""Build the SimvaTech static site: wraps each page fragment in the shared template.

Fragments live in src/pages/<path>/index.html (or src/pages/404.html). Each starts with a
front-matter comment:
<!--
title: Page title
description: One-line description for search engines
nav: home | learn | tools | labs | about | none
-->
Inside fragments, {{ROOT}} is replaced with the relative path to the site root.
"""
import os, re, shutil, sys, datetime

SRC = os.path.join(os.path.dirname(__file__), "src")
OUT = os.path.join(os.path.dirname(__file__), "dist")
SITE = "https://simvatech.com"

LOGO = ('<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#c4622d"/>'
        '<path d="M5 16h5l2-5 3 10 3-10 3 10 2-5h4" fill="none" stroke="#fff" stroke-width="2.4" '
        'stroke-linecap="round" stroke-linejoin="round"/></svg>')

NAV = [("home", "Home", ""), ("learn", "Learn", "learn/"), ("tools", "Tools", "tools/"), ("labs", "Labs", "labs/"), ("about", "About", "about/")]

# Languages: English pages live at the root, translations under /de/ and /bn/.
LANGS = [("en", "EN", "English"), ("de", "DE", "Deutsch"), ("bn", "বাংলা", "বাংলা")]
T = {
    "en": {"home": "Home", "learn": "Learn", "tools": "Tools", "labs": "Labs", "about": "About", "menu": "Menu",
           "tag": "Learn electronics and power engineering by doing", "terms": "Terms of use",
           "privacy": "Privacy policy (Datenschutz)", "imprint": "Legal notice (Impressum)", "lang": "Language", "theme": "Colour theme"},
    "de": {"home": "Start", "learn": "Lernen", "tools": "Tools", "labs": "Labs", "about": "Über mich", "menu": "Menü",
           "tag": "Elektronik und Energietechnik lernen durch Ausprobieren", "terms": "Nutzungsbedingungen",
           "privacy": "Datenschutz", "imprint": "Impressum", "lang": "Sprache", "theme": "Farbschema"},
    "bn": {"home": "হোম", "learn": "শিখুন", "tools": "টুলস", "labs": "ল্যাব", "about": "পরিচিতি", "menu": "মেনু",
           "tag": "হাতে-কলমে ইলেকট্রনিক্স ও পাওয়ার ইঞ্জিনিয়ারিং শিখুন", "terms": "ব্যবহারের শর্তাবলি",
           "privacy": "গোপনীয়তা নীতি (Datenschutz)", "imprint": "আইনি তথ্য (Impressum)", "lang": "ভাষা", "theme": "রঙের থিম"},
}

TEMPLATE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>try{{const t=localStorage.getItem("st-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
{alternates}
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:site_name" content="SimvaTech">
<link rel="icon" href="{root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{root}assets/css/site.css">
{extra_css}{style}
</head>
<body>
<header class="site-head"><div class="wrap">
<a class="logo" href="{root}{home_href}">{logo}<span>Simva<b>Tech</b></span></a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav">{t_menu}</button>
<nav class="nav" id="nav" aria-label="Main">{nav}</nav>
<nav class="langs" aria-label="{t_lang}">{langs}</nav>
<button class="theme-btn" type="button" aria-label="{t_theme}" title="{t_theme}"></button>
</div></header>
<main>
{body}
</main>
<footer class="site-foot"><div class="wrap">
<div>© {year} SimvaTech · {t_tag}</div>
<nav aria-label="Footer"><a href="{root}{about_href}">{t_about}</a><a href="{root}terms/index.html">{t_terms}</a><a href="{root}datenschutz/index.html">{t_privacy}</a><a href="{root}impressum/index.html">{t_imprint}</a></nav>
</div></footer>
{extra_js}<script>{{const tb=document.querySelector('.theme-btn'),R=document.documentElement,I={{auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'}},L={{auto:'auto',light:'light',dark:'dark'}};const show=()=>{{const t=R.dataset.theme||'auto';tb.innerHTML=I[t];tb.dataset.state=t;tb.title=tb.getAttribute('aria-label').split(':')[0]+': '+L[t]}};show();tb.addEventListener('click',()=>{{const n={{auto:'light',light:'dark',dark:'auto'}}[R.dataset.theme||'auto'];if(n==='auto')delete R.dataset.theme;else R.dataset.theme=n;try{{n==='auto'?localStorage.removeItem('st-theme'):localStorage.setItem('st-theme',n)}}catch(e){{}};show()}})}}</script>
<script>{{let to;const say=m=>{{let t=document.querySelector('.toast');if(!t){{t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}}t.textContent=m;t.hidden=false;clearTimeout(to);to=setTimeout(()=>t.hidden=true,5000)}};document.querySelectorAll('[data-soon]').forEach(e=>{{const f=ev=>{{if(ev.type==='keydown'&&ev.key!=='Enter'&&ev.key!==' ')return;ev.preventDefault();say(e.dataset.soon)}};e.addEventListener('click',f);e.addEventListener('keydown',f)}})}}</script>
<script>{{const b=document.querySelector('.menu-btn'),n=document.getElementById('nav');b.addEventListener('click',()=>{{const o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)}})}}</script>
{script}
</body>
</html>
"""


def parse(path):
    raw = open(path, encoding="utf-8").read()
    m = re.match(r"\s*<!--(.*?)-->", raw, re.S)
    meta = {}
    for line in m.group(1).strip().splitlines():
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip()
    rest = raw[m.end():]
    style = "\n".join(re.findall(r"<style>.*?</style>", rest, re.S))
    rest = re.sub(r"<style>.*?</style>", "", rest, flags=re.S)
    scripts = re.findall(r"<script>.*?</script>", rest, re.S)
    rest = re.sub(r"<script>.*?</script>", "", rest, flags=re.S)
    return meta, style, rest.strip(), "\n".join(scripts)


def build():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(os.path.join(SRC, "static"), OUT)
    shutil.copytree(os.path.join(SRC, "assets"), os.path.join(OUT, "assets"))
    pages_dir = os.path.join(SRC, "pages")
    urls = []
    allrel = set()
    for dirpath, _, files in os.walk(pages_dir):
        for f in files:
            if f.endswith(".html"):
                allrel.add(os.path.relpath(os.path.join(dirpath, f), pages_dir).replace(os.sep, "/"))

    def split_lang(rel):
        for code, _, _ in LANGS[1:]:
            if rel.startswith(code + "/"):
                return code, rel[len(code) + 1:]
        return "en", rel

    def localized(code, base):
        rel = base if code == "en" else f"{code}/{base}"
        return rel if rel in allrel else None

    for rel in sorted(allrel):
            src = os.path.join(pages_dir, rel)
            depth = rel.count("/")
            root = "/" if rel == "404.html" else "../" * depth
            meta, style, body, script = parse(src)
            url_path = "" if rel == "index.html" else (rel[:-len("index.html")] if rel.endswith("/index.html") else rel)
            code, base = split_lang(rel)
            t = T[code]
            def link(b):
                return localized(code, b) or b
            nav = "".join(
                f'<a href="{root}{link(href + "index.html")}"{" aria-current=\"page\"" if meta.get("nav") == key else ""}>{t[key]}</a>'
                for key, label, href in NAV)
            alts, langs = [], []
            for lc, short, name in LANGS:
                target = localized(lc, base)
                if target and rel != "404.html":
                    tp = "" if target == "index.html" else target[:-len("index.html")]
                    alts.append(f'<link rel="alternate" hreflang="{lc}" href="{SITE}/{tp}">')
                href = target or localized(lc, "index.html") or rel
                cur = ' aria-current="true"' if lc == code else ""
                langs.append(f'<a href="{root}{href}" hreflang="{lc}" lang="{lc}" title="{name}"{cur}>{short}</a>')
            if len(alts) > 1:
                alts.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}/{"" if base == "index.html" else base[:-len("index.html")]}">')
            else:
                alts = []
            html = TEMPLATE.format(lang=meta.get("lang", code), title=meta["title"], description=meta["description"],
                                   canonical=f"{SITE}/{url_path}", root=root, logo=LOGO, nav=nav, style=style,
                                   alternates="\n".join(alts), langs="".join(langs), t_menu=t["menu"], t_lang=t["lang"],
                                   t_tag=t["tag"], t_about=t["about"], t_terms=t["terms"], t_privacy=t["privacy"],
                                   t_imprint=t["imprint"], t_theme=t["theme"], about_href=link("about/index.html"), home_href=link("index.html"),
                                   body=body, script=script,
                                   extra_css="".join(f'<link rel="stylesheet" href="{root}assets/css/{c.strip()}.css">\n' for c in meta.get("css","").split(",") if c.strip()),
                                   extra_js="".join(f'<script src="{root}assets/js/{j.strip()}.js"></script>\n' for j in meta.get("js","").split(",") if j.strip()), year=datetime.date.today().year)
            html = html.replace("{{ROOT}}", root)
            dst = os.path.join(OUT, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, "w", encoding="utf-8").write(html)
            if rel != "404.html" and meta.get("sitemap", "yes") != "no":
                urls.append(f"{SITE}/{url_path}")
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in sorted(urls)]
    sm.append("</urlset>")
    open(os.path.join(OUT, "sitemap.xml"), "w").write("\n".join(sm) + "\n")
    open(os.path.join(OUT, "favicon.svg"), "w").write(LOGO.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))
    print(f"built {len(urls)} pages -> {OUT}")


if __name__ == "__main__":
    build()
