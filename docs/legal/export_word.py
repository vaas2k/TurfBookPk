"""Export the reviewed Markdown policy drafts as standalone Word documents.

Uses only Python's standard library so the handoff can be regenerated without
installing a document converter. Run from any directory: python export_word.py
"""

from __future__ import annotations

from datetime import datetime, timezone
from html import escape
from pathlib import Path
import re
from xml.etree import ElementTree
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(__file__).resolve().parent / "word"
SOURCES = {
    "TurfBookPK_Privacy_Policy_DRAFT.docx": ROOT / "docs/PRIVACY_POLICY_DRAFT.md",
    "TurfBookPK_Player_Terms_DRAFT.docx": ROOT / "docs/legal/PLAYER_TERMS_DRAFT.md",
    "TurfBookPK_Terms_of_Use_DRAFT.docx": ROOT / "docs/legal/TERMS_OF_USE_DRAFT.md",
    "TurfBookPK_Cancellation_Refund_Policy_DRAFT.docx": ROOT / "docs/legal/CANCELLATION_REFUND_POLICY_DRAFT.md",
    "TurfBookPK_Vendor_Agreement_DRAFT.docx": ROOT / "docs/legal/VENDOR_AGREEMENT_DRAFT.md",
    "TurfBookPK_Account_Deletion_Request_DRAFT.docx": ROOT / "docs/legal/ACCOUNT_DELETION_PAGE_DRAFT.md",
}


def xml_text(value: str) -> str:
    return escape(value, quote=False)


def run(value: str, bold: bool = False) -> str:
    prop = "<w:rPr><w:b/></w:rPr>" if bold else ""
    return f'<w:r>{prop}<w:t xml:space="preserve">{xml_text(value)}</w:t></w:r>'


INLINE = re.compile(r"(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))")


def inline_runs(value: str) -> str:
    parts: list[str] = []
    cursor = 0
    for match in INLINE.finditer(value):
        if match.start() > cursor:
            parts.append(run(value[cursor : match.start()]))
        token = match.group()
        if token.startswith("**"):
            parts.append(run(token[2:-2], bold=True))
        else:
            label = token[1 : token.index("](")]
            parts.append(run(f"{label} (see separate document)"))
        cursor = match.end()
    if cursor < len(value):
        parts.append(run(value[cursor:]))
    return "".join(parts) or run("")


def paragraph(value: str, style: str = "Normal") -> str:
    return f'<w:p><w:pPr><w:pStyle w:val="{style}"/></w:pPr>{inline_runs(value)}</w:p>'


def table(rows: list[list[str]]) -> str:
    width = max(len(row) for row in rows)
    cells = []
    for index, row in enumerate(rows):
        cell_xml = []
        for value in row + [""] * (width - len(row)):
            shade = '<w:shd w:fill="EAF1EC"/>' if index == 0 else ""
            cell_xml.append(
                '<w:tc><w:tcPr><w:tcW w:w="2200" w:type="dxa"/>'
                f'{shade}</w:tcPr>{paragraph(value, "TableHeader" if index == 0 else "TableText")}</w:tc>'
            )
        cells.append("<w:tr>" + "".join(cell_xml) + "</w:tr>")
    return (
        '<w:tbl><w:tblPr><w:tblBorders>'
        '<w:top w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '<w:left w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '<w:bottom w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '<w:right w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '<w:insideH w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '<w:insideV w:val="single" w:sz="4" w:color="CAD6CE"/>'
        '</w:tblBorders></w:tblPr>' + "".join(cells) + "</w:tbl>"
    )


def document(markdown: str) -> str:
    lines = markdown.splitlines()
    blocks: list[str] = []
    index = 0
    while index < len(lines):
        line = lines[index].strip()
        if not line or line == "---":
            index += 1
            continue
        if line.startswith("| "):
            rows: list[list[str]] = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                parts = [part.strip() for part in lines[index].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-{2,}:?", part) for part in parts):
                    rows.append(parts)
                index += 1
            blocks.append(table(rows))
            continue
        if line.startswith("# "):
            blocks.append(paragraph(line[2:], "Title"))
        elif line.startswith("## "):
            blocks.append(paragraph(line[3:], "Heading1"))
        elif line.startswith("### "):
            blocks.append(paragraph(line[4:], "Heading2"))
        elif line.startswith("- "):
            blocks.append(paragraph("• " + line[2:], "ListText"))
        elif re.match(r"^\d+\. ", line):
            blocks.append(paragraph(line, "ListText"))
        else:
            blocks.append(paragraph(line, "Normal"))
        index += 1
    section = (
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" '
        'w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>'
    )
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:body>' + "".join(blocks) + section + '</w:body></w:document>'
    )


STYLES = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="160" w:line="300" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="21"/><w:color w:val="202B25"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="280"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="164A35"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="260" w:after="100"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/><w:color w:val="164A35"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="180" w:after="80"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="22"/><w:color w:val="164A35"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="ListText"><w:name w:val="List Text"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="420" w:hanging="260"/><w:spacing w:after="90"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="TableText"><w:name w:val="Table Text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="TableHeader"><w:name w:val="Table Header"/><w:basedOn w:val="TableText"/><w:rPr><w:b/></w:rPr></w:style>
</w:styles>'''


CONTENT_TYPES = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>'''


ROOT_RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>'''


DOCUMENT_RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>'''


def write_docx(path: Path, source: Path) -> None:
    body = document(source.read_text(encoding="utf-8"))
    created = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    core = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" '
        'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
        f'<dc:title>{xml_text(path.stem)}</dc:title><dc:creator>TurfBookPK</dc:creator>'
        f'<dcterms:created xsi:type="dcterms:W3CDTF">{created}</dcterms:created>'
        '</cp:coreProperties>'
    )
    app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office Word</Application></Properties>'
    parts = {
        "[Content_Types].xml": CONTENT_TYPES,
        "_rels/.rels": ROOT_RELS,
        "word/document.xml": body,
        "word/styles.xml": STYLES,
        "word/_rels/document.xml.rels": DOCUMENT_RELS,
        "docProps/core.xml": core,
        "docProps/app.xml": app,
    }
    with ZipFile(path, "w", compression=ZIP_DEFLATED) as archive:
        for name, content in parts.items():
            ElementTree.fromstring(content)
            archive.writestr(name, content)
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        ElementTree.fromstring(archive.read("word/document.xml"))


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for filename, markdown_file in SOURCES.items():
        write_docx(OUTPUT / filename, markdown_file)
        print(OUTPUT / filename)
