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

TEMPLATE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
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
<a class="logo" href="{root}index.html">{logo}<span>Simva<b>Tech</b></span></a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Main">{nav}</nav>
</div></header>
<main>
{body}
</main>
<footer class="site-foot"><div class="wrap">
<div>© {year} SimvaTech · Learn electronics and power engineering by doing</div>
<nav aria-label="Footer"><a href="{root}about/index.html">About</a><a href="{root}terms/index.html">Terms of use</a><a href="{root}datenschutz/index.html">Privacy policy (Datenschutz)</a><a href="{root}impressum/index.html">Legal notice (Impressum)</a></nav>
</div></footer>
{extra_js}<script>{{const b=document.querySelector('.menu-btn'),n=document.getElementById('nav');b.addEventListener('click',()=>{{const o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)}})}}</script>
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
    for dirpath, _, files in os.walk(pages_dir):
        for f in files:
            if not f.endswith(".html"):
                continue
            src = os.path.join(dirpath, f)
            rel = os.path.relpath(src, pages_dir).replace(os.sep, "/")
            depth = rel.count("/")
            root = "/" if rel == "404.html" else "../" * depth
            meta, style, body, script = parse(src)
            url_path = "" if rel == "index.html" else (rel[:-len("index.html")] if rel.endswith("/index.html") else rel)
            nav = "".join(
                f'<a href="{root}{href}index.html"{" aria-current=\"page\"" if meta.get("nav") == key else ""}>{label}</a>'
                for key, label, href in NAV)
            html = TEMPLATE.format(lang=meta.get("lang", "en"), title=meta["title"], description=meta["description"],
                                   canonical=f"{SITE}/{url_path}", root=root, logo=LOGO, nav=nav, style=style,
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
