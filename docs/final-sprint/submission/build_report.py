"""Generate the five-page CodeElitePune product report using local, public inputs."""
import io
import json
import os
import re
from pathlib import Path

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
REVISION = '6ed113c334b7350e4ac82ad416575592a45a37ca'
RELEASE = REPO + '/tree/' + REVISION
APP = 'https://briefready.junaidahamed.cv/app'
REPORT = 'https://briefready.junaidahamed.cv/benchmarks'
STUDY = 'benchmarks/runs/2026-12-14-round3/'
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


def header(index, section, title=None):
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
    if title:
        text(M, 144, title, 30.5, 'Title')
    rule(790, color='#3A4562' if dark else RULE)
    color = WASH if dark else MUTED
    tag(M, 813, 'Team Crashout   /   Junaid Ahamed   /   14 Dec 2026', color)
    tag(R, 813, f'0{index}  /  05', color, True)


def cover():
    header(1, 'Final product report')
    text(M-1, 178, 'What can I promise', 47, 'Title', PAPER)
    text(M-1, 228, 'this client?', 47, 'Title', PAPER)
    block(M, 270, COL-10, 'BriefReady turns a client message into an editable brief, a builder checklist and ranked questions. Before quoting a job, a freelancer can check each promise against the original words.', 14.1, 19.3, WASH)
    rect(M, 342, COL, 149, PAPER)
    tag(M+19, 369, 'Client request   /   Fictional example D07-A')
    text(M+19, 402, 'Print 12 seed packets. Printing the seed packets is', 16.4, 'Bold')
    phrase = 'contingent on nursery approval.'
    length = width(phrase, 16.4, 'Bold')
    rect(M+17, 412, length+4, 21, LIME)
    text(M+19, 428, phrase, 16.4, 'Bold')
    text(M+19, 454, 'Write a care guide for the seedlings.', 16.4, 'Bold')
    tag(M, 521, 'Round 2   /   Checklist', WASH)
    tag(M+245, 521, 'Round 3   /   Checklist', LIME)
    text(M, 549, 'Print 12 seed packets.', 14, 'Bold', PAPER)
    block(M+245, 549, COL-245, 'Print 12 seed packets, contingent on nursery approval', 14, 18, PAPER, 'Bold')
    block(M, 604, COL, 'In this offline replay, both checkers received the same incomplete suggestion. Round 3 recovered the approval condition from the next sentence. The care guide stayed unconditional.', 11.5, 15.8, WASH)
    rule(668, color='#3A4562')
    for y, name, url in [(697, 'Open the workspace', APP), (728, 'Inspect the source', RELEASE), (759, 'Read the benchmarks', REPORT)]:
        text(M, y, name, 11.5, 'Bold', PAPER)
        short = REPO.removeprefix('https://') + '  /  ' + REVISION[:7] if url == RELEASE else url.removeprefix('https://')
        link(M+163, y, short, url, LIME, 10.5)
    page.showPage()


def workflow(info):
    header(2, 'Features and architecture', 'From paste to handoff')
    end = block(M, 174, COL, 'Paste a message or try a fictional example. Select Review request. The original stays beside the review on desktop and within reach on a narrow screen.', 12.3, 17)
    assert end < 228
    # One pipeline with a single source of checked records.
    rect(M, 223, COL, 70, WASH)
    steps = [('01', 'React client', 'Text + revision'), ('02', 'Node.js API', 'Local or GLM'), ('03', 'Clause checks', 'Source evidence'), ('04', 'Shared review', 'Three outputs')]
    for i, (n, title, desc) in enumerate(steps):
        x = M + 12 + i*127
        tag(x, 241, n)
        text(x, 261, title, 11.6, 'Bold')
        text(x, 278, desc, 9.7, 'Body', MUTED)
        if i < 3:
            text(x+103, 257, '>', 12.5, 'Mono', BLUE)
    sections = [
        ('Intake', info['intake']),
        ('Evidence', 'Use View source on a Confirmed or Unclear item to highlight its exact words. Missing explains a gap. The verifier checks owners, phases, quantities, exclusions and conditions in the surrounding clause.'),
        ('Questions', 'Questions rank by the number of affected tasks. When two compatible interpretations survive, the reviewer can compare both before asking the client. Neither example becomes promised work.'),
        ('Editing', 'Save, cancel or restore a change. Stronger wording stays in user notes. An unsupported quantity stays open in the checklist. Copy the brief, checklist, all questions or one question. Clipboard denial opens selectable text.'),
        ('Recovery', 'Blank and oversized requests have input checks. Retry keeps the draft after a technical failure. Start new request clears the old review. Keyboard users can jump to evidence and return to the selected item.'),
    ]
    y = 319
    for name, body in sections:
        rule(y-8)
        text(M, y+10, name, 12.5, 'Bold', BLUE)
        end = block(M+101, y+10, COL-101, body, 11.05, 14.9)
        assert end <= y+72, (name, end-y)
        y += 73
    rule(676)
    tag(M, 700, 'Implementation and privacy')
    end = block(M, 721, COL, 'React and Node.js share one TypeScript review model on Vercel. Adaption GLM 5.3 Flash proposes records. The server validates them before generating a review. Credentials stay server-side. The app keeps text and edits in tab memory. Only submit text you can share with the provider.', 10.95, 14.5)
    assert end <= 785
    page.showPage()


def commitments(info):
    header(3, 'Work since Round 2', 'How the three promises held up')
    block(M, 172, COL, 'The wording below comes from the Round 2 entry. Each result links to a way to inspect it.', 11.4, 16, MUTED)
    outcomes = [
        ('Broader reviews', info['accuracy'], 'Inspect the comparison', REPORT),
        ('Input relevance', info['relevance'], 'Inspect the qualification results', REPO + '/tree/main/' + QUALIFICATION),
        ('Dataset and pilot', 'Public v3 adds 144 development cases across 31 fields. The opt-in calendar reports a source and dates alongside the review. Checked scope stays unchanged.', 'Inspect the public v3 labels', REPO + '/tree/main/' + DATA),
    ]
    for i, ((heading, quote), (_, note, action, url)) in enumerate(zip(promises(), outcomes)):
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
    header(4, 'Testing and limitations', 'How much scope survived?')
    end = block(M, 172, COL, info['method'], 11.65, 16.1)
    assert end < 237
    rect(M, 235, COL, 33, INK)
    tag(M+11, 256, 'Measure', PAPER)
    heads = info['columns']
    assert 2 <= len(heads) <= 4
    positions = [R-12-(len(heads)-i-1)*min(105, 292/len(heads)) for i in range(len(heads))]
    for i, title in enumerate(heads):
        tag(positions[i], 256, title, LIME if i % 2 == 1 else PAPER, True)
    assert 4 <= len(info['metrics']) <= 8
    h = min(35, 214 / len(info['metrics']))
    for i, (name, *values) in enumerate(info['metrics']):
        y = 268 + i*h
        if i % 2 == 0:
            rect(M, y, COL, h, '#EBECF4')
        assert len(values) == len(heads)
        assert M+11+width(name, 11.25, 'Body') < positions[0]-65, name
        text(M+11, y+h/2+4, name, 11.25)
        for j, item in enumerate(values):
            assert width(item, 10.9, 'Mono') < 66
            text(positions[j], y+h/2+4, item, 10.9, 'Mono', BLUE if j % 2 == 1 else MUTED, True)
    if len(heads) == 4:
        rect(positions[1]+8, 268, .8, len(info['metrics'])*h, RULE)
    y += h + 22
    end = block(M, y, COL, info['limits'], 11.25, 15.9)
    assert end < 572
    end = block(M, 579, COL, info['followUp'], 10.6, 14.5, MUTED)
    assert end < 609
    rule(615)
    tag(M, 638, 'Workflow checks')
    end = block(M, 661, COL, info['testing'], 11.25, 15.6)
    assert end < 745
    link(M, 774, 'Round 3 comparison', REPO + '/tree/main/' + STUDY)
    link(M+177, 774, 'Final qualification results', REPO + '/tree/main/' + QUALIFICATION)
    page.showPage()


def roadmap(info):
    data = load(DATA + 'manifest.json')
    lookup = load(CALENDAR + 'receipt.json')
    header(5, 'Dataset, pilot and roadmap', 'What the evidence supports')
    for i, (value, label) in enumerate([
        (data['accepted'], 'Synthetic cases'), (data['stems'], 'Scenario groups'),
        (sum(item['atoms'] for item in data['splits']), 'Scope requirements')]):
        x = M + i*174
        text(x, 205, str(value), 35.5, 'Title', BLUE)
        text(x, 225, label, 11.5, 'Bold')
    end = block(M, 257, COL, 'Public v3 covers software, architecture, vehicle procurement and general work. Each group has a request, a controlled change, a mixed message and an unrelated question. Codex wrote and checked the development labels. The held-out study used independently authored inputs.', 11.3, 15.1)
    assert end <= 337
    link(M, 343, 'Review the public dataset', REPO + '/tree/main/' + DATA)
    link(M+198, 343, 'Read the hosted pilot receipt', REPO + '/blob/main/' + CALENDAR + 'release.json')
    rule(364)
    tag(M, 388, 'The opt-in public calendar')
    def count(k):
        return f"{lookup['controlled'][k]['passed']}/{lookup['controlled'][k]['scheduled']}"
    end = block(M, 412, COL, f"After a review, choose a UK region and date to check GOV.UK. The pilot passed {count('supported')} context checks, {count('suppressed')} suppression checks, {count('faults')} fault checks and {count('scopeIsolation')} comparisons of rendered and copied output. A signed-out hosted run verified one date and identical review outputs.", 11.3, 15.1)
    assert end < 491
    rule(492)
    tag(M, 518, 'Next tests')
    for i, (topic, detail) in enumerate(info['roadmap']):
        y = 544 + i*42
        text(M, y, topic, 11.35, 'Bold')
        end = block(M+110, y, COL-110, detail, 10.95, 14.6)
        assert end <= y+32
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
    assert {RELEASE, APP, REPORT} <= set(links) and len(links) >= 9
    assert REVISION[:7] in texts[0]
    for link_target in links:
        if link_target != RELEASE and link_target.startswith(REPO + '/'):
            local_path = re.sub(r'^/(?:tree|blob)/main/', '', link_target[len(REPO):])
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
