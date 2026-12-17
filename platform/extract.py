"""Read document text locally. No macros, links or embedded files are executed."""
import io, json, os, subprocess, sys, zipfile
from xml.etree import ElementTree as ET

data = sys.stdin.buffer.read(21 * 1024 * 1024)
def run(args, content):
    return subprocess.run(args, input=content, capture_output=True, check=True, timeout=35).stdout

def extract(ext):
    if ext == "txt":
        return [data.decode("utf-8-sig")]
    if ext == "docx":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entry = archive.getinfo("word/document.xml")
            if entry.file_size > 16_000_000:
                raise ValueError()
            xml = archive.read(entry)
            if b"<!DOCTYPE" in xml or b"<!ENTITY" in xml:
                raise ValueError()
            w = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
            root = ET.fromstring(xml)
            return ["\n".join("".join(t.text or "" for t in p.iter(w+"t")) for p in root.iter(w+"p"))]
    if ext != "pdf":
        raise ValueError()
    pages = run(["pdftotext", "-enc", "UTF-8", "-", "-"], data).decode().split("\f")
    if pages and not pages[-1].strip():
        pages.pop()
    if len(pages)>200:
        raise ValueError()
    for i, page in enumerate(pages):
        if len(page.strip())<60:
            page_no = str(i+1)
            image = run(["pdftoppm","-singlefile","-gray","-scale-to","2020","-f",page_no,"-l",page_no,"-"], data)
            pages[i] = run(["tesseract","stdin","stdout","-l","spa"],image).decode()
    return pages

if sys.platform.startswith("linux"):
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (768*1024**2,)*2)
    resource.setrlimit(resource.RLIMIT_CPU, (60,60))
os.environ["OMP_THREAD_LIMIT"]="1"
pages = [s.replace("\0","").strip() for s in extract(sys.argv[1])]
if not any(pages) or sum(map(len,pages))>2_000_000:
    raise ValueError()
print(json.dumps(pages,ensure_ascii=False))
