"""Generate the five-page CodeElitePune product report using local, public inputs."""
import io
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from fontTools.ttLib import TTFont as Font
from fontTools.varLib.instancer import instantiateVariableFont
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
REVISION = '4a61a685ca33e71f6c6eebd1c5053dfd54343261'
RELEASE = REPO + '/tree/' + REVISION
APP = 'https://briefready.junaidahamed.cv/app'
DEMO = APP + '#class-booking'
MICROJOB = APP + '#a-clear-microjob'
REPORT = 'https://briefready.junaidahamed.cv/benchmarks'
GUIDE = REPO + '/blob/main/docs/final-sprint/JUDGE-GUIDE.md'
SETUP = REPO + '#run-locally'
QUALIFICATION = 'benchmarks/runs/2026-12-14-routed-qualification/'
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
    end = block(M, 264, COL-35, 'BriefReady turns a client message into an editable project brief, a builder checklist and ranked questions. A freelancer can check the original words before quoting the job.', 14.1, 19.3, WASH)
    assert end <= 325
    rect(M, 335, 194, 34, LIME)
    text(M+15, 357, 'Try Class booking', 12.8, 'Bold')
    page.linkURL(DEMO, (M, H-369, M+194, H-335), relative=0, thickness=0)
    text(M+211, 357, 'Fictional example in the live workspace', 10.9, 'Body', WASH)

    rect(M, 396, COL, 178, PAPER)
    tag(M+19, 422, 'Example request')
    text(M+19, 451, 'Let customers book a class online. Each class has', 15.4, 'Bold')
    literal = '12 places.'
    highlighted = width(literal, 15.4, 'Bold')
    rect(M+17, 458, highlighted+5, 21, LIME)
    text(M+19, 474, literal, 15.4, 'Bold')
    text(M+23+highlighted, 474, 'We’ll supply the photos. No payments at launch.', 15.4, 'Bold')
    rule(497, M+19, R-19)
    for x, label, value in [(M+19, 'Capacity', '12 places'), (M+175, 'Client input', 'Photos'), (M+327, 'Launch exclusion', 'Payments')]:
        tag(x, 521, label)
        text(x, 548, value, 15.1, 'Bold')

    tag(M, 608, 'Verify it in the app', LIME)
    end = block(M, 633, COL, 'Select Review request, then View source on the capacity item. Open Checklist to verify all three details. Use Edit request to add “Only staff can confirm a place.” Run the review again to see that rule carry into scope.', 11.8, 16.5, WASH)
    assert end < 694
    rule(701, color='#3A4562')
    link(M, 726, 'Working project', APP, LIME)
    link(M+119, 726, 'Source repository', REPO, LIME)
    link(M+259, 726, 'Benchmarks', REPORT, LIME)
    link(M+366, 726, 'Judge guide', GUIDE, LIME)
    text(M, 755, 'briefready.junaidahamed.cv/app', 10.7, 'Mono', WASH)
    page.showPage()


def workflow(info):
    header(2, 'Product and usability', 'From client message to handoff', '25 + 20 points')
    end = block(M, 174, COL, 'A freelancer can use one workspace to check client scope, amend the wording and copy a brief before sending a quote. The original message stays within reach on desktop and mobile.', 11.8, 16.1)
    assert end < 228
    # One pipeline with a single source of checked records.
    rect(M, 223, COL, 70, WASH)
    steps = [('01', 'React workspace', 'Text and revision'), ('02', 'Node.js API', 'Local or GLM'), ('03', 'Clause checks', 'Quote and clause'), ('04', 'Shared review', 'Three outputs')]
    for i, (n, title, desc) in enumerate(steps):
        x = M + 12 + i*127
        tag(x, 241, n)
        text(x, 261, title, 11.6, 'Bold')
        text(x, 278, desc, 9.7, 'Body', MUTED)
        if i < 3:
            text(x+108, 257, '>', 12.5, 'Mono', BLUE)
    sections = [
        ('Intake', info['intake']),
        ('Trace the scope', 'View source highlights the client’s exact words. The checker reads the surrounding clause for ownership, quantities, deadlines, exclusions and conditions. Open decisions stay visible.'),
        ('Rank questions', 'The workspace ranks questions by the tasks their answers affect. When the request supports two plausible paths, the reviewer can compare them before asking the client.'),
        ('Edit and copy', 'Change the wording, mark a decision open or restore the original. Unsupported edits stay attributed to the reviewer. Copy the brief, checklist, all questions or a single question.'),
        ('Recover a draft', 'Input checks catch empty and oversized requests. Retry preserves the draft after a technical failure. Keyboard users can jump to source and return. Clipboard denial offers selectable text.'),
    ]
    y = 319
    for name, body in sections:
        rule(y-8)
        text(M, y+10, name, 12.5, 'Bold', BLUE)
        end = block(M+118, y+10, COL-118, body, 11.05, 14.9)
        assert end <= y+72, (name, end-y)
        y += 73
    rule(676)
    tag(M, 700, 'Implementation and data handling')
    end = block(M, 721, COL, 'React and Node.js share a TypeScript review model on Vercel. Adaption GLM 5.3 Flash proposes scope records, and the server checks them before they reach the outputs. Credentials stay server-side. The workspace retains text and edits in tab memory.', 10.95, 14.5)
    assert end <= 785
    page.showPage()


def commitments(info):
    header(3, 'Work since Round 2', 'The three improvements', '20 points')
    block(M, 171, COL, 'Crashout built and tested all three improvements. The original commitments are shown with the evidence and rollout decisions.', 11.25, 15.5, MUTED)
    outcomes = [
        (info['accuracy'], 'Inspect broader scope and accuracy results', REPORT + '#qualification'),
        (info['relevance'], 'Inspect relevance controls and release decision', REPO + '/blob/main/docs/final-sprint/FILING-AUDIT.md#2-off-topic-and-mixed-messages'),
        ('Published 288 labelled cases and reproducible replays. Shipped the opt-in GOV.UK calendar with dates and source. All 9 checks preserved scope and exports.', 'Inspect the labelled corpus and live pilot evidence', REPORT + '#release-evidence'),
    ]
    for i, ((heading, quote), (note, action, url)) in enumerate(zip(promises(), outcomes)):
        y = 207 + 192*i
        rule(y)
        text(M, y+30, f'0{i+1}', 15, 'Mono', BLUE)
        text(M+38, y+30, heading + '.', 17.8, 'Bold')
        end = block(M+38, y+52, COL-38, '“' + quote + '”', 10.8, 14.3, MUTED)
        start = end+1
        end = block(M+49, end+12, COL-49, note, 10.85, 14.5, INK, 'Bold')
        rect(M+38, start, 2, end-start-11, BLUE)
        assert end < y+169, (heading, end-y)
        link(M+38, y+174, action, url)
    page.showPage()


def results(info):
    header(4, 'Reliability under normal use', 'What passed on the live build', '20 points')
    release = load(QUALIFICATION + 'release.json')
    local = release['repositoryChecks']
    signed_out = release['signedOut']
    cards = [
        (local['unitAndService'], 'Unit and API checks'),
        (local['controlledChromium'], 'Controlled browser checks'),
        (signed_out['browserChecks']['passed'] + int(signed_out['calendarRun']['passed']), 'Signed-out checks'),
    ]
    rect(M, 167, COL, 72, WASH)
    for i, (count, label) in enumerate(cards):
        x = M + 13 + i*171
        text(x, 202, str(count), 31.5, 'Title', BLUE)
        text(x, 224, label, 10.2, 'Bold')
    end = block(M, 259, COL, info['testing'], 10.75, 14.6)
    assert end <= 305
    rule(313)
    tag(M, 335, 'Frozen comparisons against the filed Round 2 build')
    end = block(M, 356, COL, info['method'], 10.5, 14.4, MUTED)
    assert end <= 401
    table_y = 405
    rect(M, table_y, COL, 29, INK)
    tag(M+10, table_y+18, 'Measure', PAPER)
    heads = info['columns']
    assert 2 <= len(heads) <= 4
    positions = [R-12-(len(heads)-i-1)*min(105, 292/len(heads)) for i in range(len(heads))]
    for i, title in enumerate(heads):
        tag(positions[i], table_y+18, title, LIME if i % 2 == 1 else PAPER, True)
    assert 4 <= len(info['metrics']) <= 8
    h = min(28, 173 / len(info['metrics']))
    for i, (name, *values) in enumerate(info['metrics']):
        y = table_y+29 + i*h
        if i % 2 == 0:
            rect(M, y, COL, h, '#EBECF4')
        assert len(values) == len(heads)
        assert M+11+width(name, 11.25, 'Body') < positions[0]-65, name
        text(M+11, y+h/2+4, name, 11.25)
        for j, item in enumerate(values):
            assert width(item, 10.9, 'Mono') < 66
            text(positions[j], y+h/2+4, item, 10.9, 'Mono', BLUE if j % 2 == 1 else MUTED, True)
    if len(heads) == 4:
        rect(positions[1]+8, table_y+29, .8, len(info['metrics'])*h, RULE)
    end = block(M, 627, COL, info['limits'], 10.7, 14.5)
    assert end <= 689
    end = block(M, 694, COL, info['followUp'], 10.4, 14.2, MUTED)
    assert end <= 726
    link(M, 747, 'Production checks', REPORT + '#release-evidence')
    link(M+166, 747, 'Full qualification', REPORT + '#qualification')
    link(M+330, 747, f'Tested source {REVISION[:7]}', RELEASE)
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
    tag(M, 484, 'Acceptance checks for the next release')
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
