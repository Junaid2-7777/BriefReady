"""Generate the five-page CodeElitePune product report using local, public inputs."""
import io
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from fontTools.ttLib import TTFont as Font
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / 'output/pdf/BriefReady_Round3_Crashout.pdf'
REPO = 'https://github.com/Junaid2-7777/BriefReady'
REVISION = '93b91efd573c8c0e39f5d3c37b512261eace8a9b'
RELEASE = REPO + '/tree/' + REVISION
APP = 'https://briefready.junaidahamed.cv/app'
DEMO = APP + '#class-booking'
MICROJOB = APP + '#a-clear-microjob'
REPORT = 'https://briefready.junaidahamed.cv/benchmarks'
GUIDE = REPO + '/blob/main/docs/final-sprint/JUDGE-GUIDE.md'
SETUP = REPO + '#run-locally'
QUALITY = 'benchmarks/runs/2026-12-14-quality-follow-up/'
CALENDAR = 'benchmarks/runs/2026-12-14-bank-holidays/'
DATA = 'benchmarks/corpus/v3/'
W, H = A4
M = 42
R = W - M
COL = R - M

INK = '#151B2D'
PAPER = '#F6F4ED'
BLUE = '#3846D9'
LIME = '#D9F779'
MUTED = '#505971'
RULE = '#D1D5DF'
WASH = '#DEE3FF'


def load(relative):
    return json.loads((ROOT / relative).read_text(encoding='utf-8'))


def register_fonts():
    for name, family, weight in [('Body', 'mona-sans', 440), ('Bold', 'mona-sans', 680),
                                 ('Title', 'mona-sans', 770), ('Mono', 'geist-mono', 540)]:
        src = ROOT / f'node_modules/@fontsource-variable/{family}/files/{family}-latin-wght-normal.woff2'
        face = Font(src, recalcTimestamp=False)
        instantiateVariableFont(face, {'wght': weight}, inplace=True)
        face.flavor = None
        for rec in face['name'].names:
            if rec.nameID in (1, 4, 6):
                rec.string = ('BriefReady' + name).encode(rec.getEncoding())
        buf = io.BytesIO()
        face.save(buf)
        buf.seek(0)
        pdfmetrics.registerFont(TTFont(name, buf))


def promises():
    source = (HERE.parent / 'README.md').read_text(encoding='utf-8')
    items = re.findall(r'^> \*\*(.+?)\.\*\* (.+)$', source, flags=re.M)
    assert len(items) == 3
    return items


def width(value, size, font):
    return pdfmetrics.stringWidth(value, font, size)


def text(x, y, value, size=11.4, font='Body', color=INK, right=False):
    length = width(value, size, font)
    if right:
        x -= length
    assert x >= 0 and x + length <= W and 0 < y < H, (value, length)
    page.setFillColor(HexColor(color))
    page.setFont(font, size)
    page.drawString(x, H - y, value)
    return length


def tag(x, y, value, color=BLUE, right=False):
    return text(x, y, value.upper(), 9.3, 'Mono', color, right)


def block(x, y, max_width, message, size=11.4, leading=16, color=INK, font='Body'):
    """Draw wrapped lines and return the following baseline."""
    line = ''
    for word in message.split():
        candidate = (line + ' ' + word).strip()
        if line and width(candidate, size, font) > max_width:
            text(x, y, line, size, font, color)
            y += leading
            line = word
        else:
            line = candidate
    if line:
        text(x, y, line, size, font, color)
        y += leading
    return y


def rect(x, y, w, h, color):
    page.setFillColor(HexColor(color))
    page.rect(x, H - y - h, w, h, stroke=0, fill=1)


def rounded(x, y, w, h, color, radius=7):
    page.setFillColor(HexColor(color))
    page.roundRect(x, H - y - h, w, h, radius, stroke=0, fill=1)


def review_image(x, y, w, h):
    path = ROOT / 'branding/readme/class-booking-review.png'
    with Image.open(path) as image:
        pixels_w, pixels_h = image.size
    page.saveState()
    frame = page.beginPath()
    frame.roundRect(x, H-y-h, w, h, 6)
    page.clipPath(frame, stroke=0, fill=0)
    drawn_h = w * pixels_h / pixels_w
    page.drawImage(str(path), x, H-y-drawn_h, w, drawn_h)
    page.restoreState()


def rule(y, x=M, x2=R, color=RULE):
    rect(x, y, x2 - x, 0.8, color)


def link(x, y, label, url, color=BLUE, size=10.6):
    length = text(x, y, label, size, 'Bold', color)
    rect(x, y + 2.3, length, .55, color)
    page.linkURL(url, (x, H-y-5, x+length, H-y+size), relative=0, thickness=0)


def header(index, section, title=None, points=None):
    dark = index == 1
    page.bookmarkPage(f'page{index}')
    page.addOutlineEntry(section, f'page{index}')
    rect(0, 0, W, H, INK if dark else PAPER)
    logo = 'reverse' if dark else 'primary'
    size = 157 if dark else 113
    page.drawImage(str(ROOT / f'branding/logos/briefready-{logo}.png'), M, H-32-size*256/1448,
                   size, size*256/1448, mask='auto')
    tag(R, 49, 'CodeElitePune   /   Round 3', WASH if dark else MUTED, True)
    rule(75, color='#3A4562' if dark else RULE)
    tag(M, 103, f'0{index}   /   {section}', LIME if dark else BLUE)
    if points:
        tag(R, 103, 'Rubric ' + points, MUTED, True)
    if title:
        text(M, 144, title, 30.5, 'Title')
    rule(790, color='#3A4562' if dark else RULE)
    color = WASH if dark else MUTED
    tag(M, 813, 'Team Crashout   /   Junaid Ahamed   /   14 Dec 2026', color)
    tag(R, 813, f'0{index}  /  05', color, True)


def cover():
    header(1, 'Final product report')
    text(M-1, 176, 'Quote the work', 51, 'Title', PAPER)
    text(M-1, 230, 'with evidence.', 51, 'Title', PAPER)
    end = block(M, 264, COL-34, 'BriefReady turns a client message into an editable brief, a builder checklist and ranked questions. Every sourced item leads back to the words a freelancer can use to defend the quote.', 14.1, 19.3, WASH)
    assert end <= 325
    rounded(M, 335, 194, 34, LIME, 5)
    text(M+15, 357, 'Try Class booking', 12.8, 'Bold')
    page.linkURL(DEMO, (M, H-369, M+194, H-335), relative=0, thickness=0)
    text(M+211, 357, 'Open the live workspace without signing in', 10.9, 'Body', WASH)

    proof = [('24/24', 'Signed-out checks'), ('4/4', 'Blind standalone holds'), ('288', 'Labelled synthetic cases')]
    for i, (number, label) in enumerate(proof):
        x = M + i * 174
        rounded(x, 395, COL-348, 83, '#222B43')
        text(x+14, 438, number, 31, 'Title', LIME)
        text(x+14, 460, label, 10.7, 'Bold', WASH)

    rounded(M, 499, COL, 156, PAPER)
    tag(M+19, 521, 'Class booking')
    text(M+19, 545, 'Let customers book a class online. Each class has', 15.4, 'Bold')
    literal = '12 places.'
    highlighted = width(literal, 15.4, 'Bold')
    rounded(M+17, 553, highlighted+5, 21, LIME, 2)
    text(M+19, 569, literal, 15.4, 'Bold')
    text(M+23+highlighted, 569, 'We’ll supply the photos. No payments at launch.', 15.4, 'Bold')
    rule(590, M+19, R-19)
    for x, label, value in [(M+19, 'Capacity', '12 places'), (M+175, 'Client supplies', 'Photos'), (M+327, 'Out at launch', 'Payments')]:
        tag(x, 610, label)
        text(x, 635, value, 15.1, 'Bold')

    end = block(M, 687, COL, 'Run the review, view the source for the capacity, then copy the checklist. Add “Only staff can confirm a place” and review again to see staff approval carry into the brief.', 11.25, 15.5, WASH)
    assert end <= 744
    rule(744, color='#3A4562')
    link(M, 768, 'Live app', APP, LIME)
    link(M+107, 768, 'Source repository', REPO, LIME)
    link(M+253, 768, 'Benchmark highlights', REPORT, LIME)
    link(M+411, 768, 'Judge guide', GUIDE, LIME)
    page.showPage()


def workflow(info):
    header(2, 'Product and usability', 'From paste to quote', '25 + 20 points')
    end = block(M, 172, COL, 'Start with the client’s message. Check what it commits to, settle the open questions and copy work you can quote.', 12.5, 16.8)
    assert end < 215
    review_image(M, 216, COL, 296)
    text(M, 528, 'Archived Class booking review with the capacity linked to its original wording.', 9.8, 'Body', MUTED)
    rounded(M, 549, COL, 70, WASH)
    steps = [('01', 'React workspace', 'Text and revision'), ('02', 'Node.js API', 'Local or Adaption'), ('03', 'Clause checks', 'Quote and qualifiers'), ('04', 'Shared review', 'Three outputs')]
    for i, (n, title, desc) in enumerate(steps):
        x = M + 12 + i*127
        tag(x, 567, n)
        text(x, 587, title, 11.6, 'Bold')
        text(x, 604, desc, 9.7, 'Body', MUTED)
        if i < 3:
            text(x+108, 583, '>', 12.5, 'Mono', BLUE)
    columns = [
        ('Review and hand off', 'Jump to the source by keyboard. Compare compatible builds, edit or restore wording, and copy the brief, checklist or a single ranked question.'),
        ('Keep evidence in control', 'Adaption GLM 5.3 Flash proposes records. The Node API verifies them before the shared TypeScript review reaches React on Vercel. Keys stay server-side. Drafts stay in the tab.'),
    ]
    for i, (name, body) in enumerate(columns):
        x = M + i * 265
        text(x, 646, name, 13.3, 'Bold', BLUE)
        end = block(x, 665, 244, body, 10.75, 14.5)
        assert end <= 758, name
    link(M, 769, 'Test the workflow', DEMO)
    link(M+168, 769, 'Read the product and setup guide', SETUP)
    page.showPage()


def commitments(info):
    header(3, 'Work since Round 2', 'The three improvements', '20 points')
    block(M, 168, COL, 'Each filed commitment has shipped work and a public proof you can trace to its source.', 11.25, 15.5, MUTED)
    outcomes = [
        (info['accuracy'], 'Read the scope qualification', REPO + '/blob/main/' + QUALITY + 'guarded-closed-job-holdout.json'),
        (info['relevance'], 'Read the mixed-intake blind trial', REPO + '/blob/main/' + QUALITY + 'same-call-relevance-follow-up-holdout.json'),
        (info['dataset'], 'Read the calendar isolation checks', REPO + '/blob/main/' + CALENDAR + 'receipt.json'),
    ]
    for i, ((heading, quote), (note, action, url)) in enumerate(zip(promises(), outcomes)):
        y = 188 + 193*i
        rounded(M, y, COL, 184, '#ECECF5')
        text(M+15, y+28, f'0{i+1}', 13, 'Mono', BLUE)
        text(M+48, y+28, heading + '.', 16.6, 'Bold')
        end = block(M+48, y+51, COL-65, '“' + quote + '”', 10.5, 13.7, MUTED)
        start = end+1
        end = block(M+59, end+9, COL-76, note, 10.6, 13.8, INK, 'Bold')
        rect(M+48, start, 2, end-start-9, BLUE)
        assert end <= y+171, (heading, end-y)
        link(M+48, y+173, action, url)
    page.showPage()


def results(info):
    header(4, 'Reliability under normal use', 'Verified in production', '20 points')
    local = load(QUALITY + 'publication.json')['verification']
    signed_out = local['currentHostedChecks']
    cards = [
        (local['unitAndApiPassed'], 'Unit and API passes'),
        (local['controlledChromiumPassed'], 'Controlled Chromium passes'),
        (f"{signed_out['totalPassed']}/{signed_out['totalScheduled']}", 'Signed-out checks passed'),
    ]
    for i, (count, label) in enumerate(cards):
        x = M + i*174
        rounded(x, 168, COL-348, 78, WASH)
        text(x+14, 207, str(count), 32, 'Title', BLUE)
        text(x+14, 229, label, 9.85, 'Bold')
    end = block(M, 270, COL, info['testing'], 10.95, 15)
    assert end <= 338
    tag(M, 352, 'Selected measured gains')
    for i, (name, measure, method, source) in enumerate(info['metrics']):
        y = 369 + 72*i
        rule(y)
        text(M, y+23, name, 13.1, 'Bold')
        text(R, y+23, measure, 16.25, 'Title', BLUE, right=True)
        end = block(M, y+43, COL-120, method, 10.4, 13.8, MUTED)
        assert end <= y+71, name
        link(R-51, y+47, 'Evidence', REPO + '/blob/main/' + QUALITY + source, size=9.75)
    seeded = local['seededFaults']
    rounded(M, 603, COL, 105, INK)
    text(M+15, 639, f"{seeded['detected']}/{seeded['scheduled']} seeded faults caught", 23, 'Title', LIME)
    end = block(M+15, 660, COL-30, 'Checks protect clause boundaries, source offsets, ownership, conditional scope and exclusions. Browser tests cover retries, stale responses, keyboard use and denied clipboard access.', 10.45, 14.3, PAPER)
    assert end <= 707
    link(M, 746, 'Production checks', REPORT + '#release-evidence')
    link(M+165, 746, 'Benchmarks and methods', REPORT + '#quality-follow-up')
    link(M+358, 746, f'Tested source {REVISION[:7]}', RELEASE)
    page.showPage()


def roadmap(info):
    v2 = load('benchmarks/corpus/v2/manifest.json')
    v3 = load(DATA + 'manifest.json')
    lookup = load(CALENDAR + 'receipt.json')
    header(5, 'Documentation and roadmap', 'Run it, audit it, extend it', '15 points')
    rect(M, 167, COL, 108, WASH)
    tag(M+14, 190, 'Run with Node.js 24')
    text(M+14, 219, 'npm ci', 12.6, 'Mono')
    text(M+14, 242, 'npm run dev', 12.6, 'Mono')
    end = block(M+177, 196, COL-193, 'Open localhost:5173/app and try A clear microjob. That example runs locally. Add ADAPTION_API_KEY to a local .env for model-backed requests.', 10.75, 14.5)
    assert end <= 251
    link(M+177, 260, 'Open the setup and reproduction guide', SETUP)

    for i, (value, label) in enumerate([
        (v2['accepted'] + v3['accepted'], 'Labelled public cases'),
        (v2['stems'] + v3['stems'], 'Scenario groups'),
        (f"{lookup['controlled']['scopeIsolation']['passed']}/{lookup['controlled']['scopeIsolation']['scheduled']}", 'Lookup isolation checks')]):
        x = M + i*174
        text(x, 328, str(value), 35.5, 'Title', BLUE)
        text(x, 350, label, 10.8, 'Bold')
    end = block(M, 375, COL, 'The versioned synthetic corpus covers software, architecture, vehicle procurement and other work. Independent holdouts stayed sealed. The live opt-in GOV.UK lookup reports a source, date and check time. It preserves the rendered and copied review.', 10.9, 14.6)
    assert end <= 433
    link(M, 438, 'Public dataset and manifests', REPO + '/tree/main/' + DATA)
    link(M+223, 438, 'Hosted calendar receipt', REPO + '/blob/main/' + CALENDAR + 'release.json')
    rule(461)
    tag(M, 484, 'What I’ll validate next')
    for i, (topic, detail) in enumerate(info['roadmap']):
        y = 510 + i*48
        text(M, y, topic, 11.35, 'Bold')
        end = block(M+110, y, COL-110, detail, 10.95, 14.6)
        assert end <= y+45
    rect(M, 671, COL, 103, INK)
    tag(M+14, 694, 'Team Crashout   /   Sole entrant and team leader', LIME)
    end = block(M+14, 717, COL-28, 'Junaid Ahamed selected the product direction and the three commitments, directed the build and owns the final submission. OpenAI Codex agents assisted with implementation, synthetic data, automated tests, evaluation, documentation and this report.', 10.9, 14.75, PAPER)
    assert end < 776
    page.showPage()


def verify(path):
    pdf = PdfReader(path)
    assert len(pdf.pages) == 5 and len(pdf.outline) == 5
    texts = [' '.join(p.extract_text().split()) for p in pdf.pages]
    for index, body in enumerate(texts, start=1):
        assert f'0{index} / 05' in body and '\ufffd' not in body
    for heading, promise in promises():
        assert heading + '.' in texts[2] and promise in texts[2]
    links = [str(item.get_object()['/A']['/URI']) for p in pdf.pages for item in p.get('/Annots', [])]
    assert {RELEASE, APP, DEMO, REPORT, GUIDE, SETUP} <= set(links) and len(links) >= 12
    assert REVISION[:7] in texts[3]
    assert all(label in ' '.join(texts) for label in ['25 + 20 POINTS', '20 POINTS', '15 POINTS'])
    for link_target in links:
        if link_target != RELEASE and link_target.startswith(REPO + '/'):
            suffix = urlsplit(link_target).path.removeprefix(urlsplit(REPO).path)
            local_path = re.sub(r'^/(?:tree|blob)/main/', '', suffix)
            assert (ROOT / local_path).exists(), local_path
    print(f'Checked {len(texts)} pages, all three declarations and {len(links)} link annotations.')


def build(info, path=OUT):
    global page
    # Fix the document date so identical approved inputs render reproducibly.
    os.environ['SOURCE_DATE_EPOCH'] = '1797197400'
    register_fonts()
    path.parent.mkdir(parents=True, exist_ok=True)
    page = canvas.Canvas(str(path), pagesize=A4, invariant=1, pageCompression=1)
    page.setTitle('BriefReady | CodeElitePune Round 3 product report')
    page.setAuthor('Junaid Ahamed | Team Crashout')
    page.setCreator('BriefReady / product report generator')
    page.setSubject('Evidence-linked scope reviews for freelancers, 14 December 2026')
    cover()
    workflow(info)
    commitments(info)
    results(info)
    roadmap(info)
    page.save()
    verify(path)


if __name__ == '__main__':
    build(load('docs/final-sprint/submission/evidence.json'))
