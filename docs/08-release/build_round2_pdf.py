"""Build the judge-facing Round 2 packet with Python and ReportLab."""

from argparse import ArgumentParser
from html import escape
import json
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


REPO = 'https://github.com/Junaid2-7777/BriefReady'
LEDGER = 'docs/08-release/evidence/evaluation.md'
BOOKING = 'Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.'
W, H = A4
MARGIN = 45
BODY = W - 2 * MARGIN
INK, GREEN, MUTED = map(HexColor, ('#182D20', '#325840', '#4C6052'))
LIME, WASH, LINE = map(HexColor, ('#D9ED9C', '#F2F6EB', '#D5DFD3'))
PAPER, AMBER = map(HexColor, ('#FAFCF7', '#735618'))


def register_fonts():
    windows = Path('C:/Windows/Fonts')
    choices = [('Body', 'segoeui.ttf'), ('Body-Bold', 'segoeuib.ttf'),
               ('Body-Italic', 'segoeuii.ttf'), ('Display', 'georgia.ttf'), ('Code', 'consola.ttf')]
    if not all((windows / filename).exists() for _, filename in choices):
        return 'Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Times-Roman', 'Courier'
    for name, filename in choices:
        pdfmetrics.registerFont(TTFont(name, str(windows / filename)))
    pdfmetrics.registerFontFamily('Body', normal='Body', bold='Body-Bold', italic='Body-Italic', boldItalic='Body-Bold')
    return tuple(name for name, _ in choices)


class Packet:
    def __init__(self, args):
        self.args = args
        self.body, self.bold, self.italic, self.display, self.code = register_fonts()
        self.canvas = Canvas(str(args.output), pagesize=A4, pageCompression=1, invariant=1)
        self.canvas.setTitle('BriefReady | Round 2 project report')
        self.canvas.setAuthor('Team Crashout • Junaid Ahamed')
        self.canvas.setCreator('BriefReady Round 2 packet generator')
        self.canvas.setDateFormatter(lambda *_: 'D:20261207')
        self.canvas.setSubject('CodeElitePune Hackathon, Round 2')
        self.tree = REPO + '/tree/' + (args.revision or 'main')
        self.blob = REPO + '/blob/' + (args.revision or 'main') + '/'
        self.evidence_blob = REPO + '/blob/' + args.release_ref + '/'
        self.page = 0

    def box(self, x, y, w, h, fill, border=None, radius=8):
        self.canvas.setFillColor(fill)
        self.canvas.setStrokeColor(border or fill)
        self.canvas.roundRect(x, H-y-h, w, h, radius, fill=1, stroke=bool(border))

    def rule(self, x1, x2, y):
        self.canvas.setStrokeColor(LINE)
        self.canvas.setLineWidth(0.65)
        self.canvas.line(x1, H-y, x2, H-y)

    def text(self, body, x, y, w=BODY, size=11, leading=15, color=INK, face=None):
        style = ParagraphStyle('text', fontName=face or self.body, fontSize=size, leading=leading,
                               textColor=color, allowWidows=0, allowOrphans=0)
        paragraph = Paragraph(body, style)
        _, height = paragraph.wrap(w, H)
        if y + height > H - 57:
            raise ValueError(f'Page {self.page} overflow at {round(y+height)}: {body[:80]}')
        paragraph.drawOn(self.canvas, x, H-y-height)
        return y + height

    def label(self, text, x, y, w=BODY, color=GREEN):
        return self.text(text.upper(), x, y, w, 8.7, 11, color, self.bold)

    def title(self, text, x=MARGIN, y=79, w=BODY, size=36, color=INK):
        return self.text(text, x, y, w, size, size + 3, color, self.display)

    def link(self, label, url):
        return f'<link href="{escape(url, quote=True)}" color="#325840"><u>{escape(label)}</u></link>'

    def start(self, name, key):
        self.page += 1
        self.canvas.bookmarkPage(key)
        self.canvas.addOutlineEntry(name, key)
        self.canvas.setFillColor(PAPER)
        self.canvas.rect(0, 0, W, H, fill=1, stroke=0)
        self.box(MARGIN, 27, 14, 14, LIME, radius=4)
        self.canvas.setStrokeColor(INK)
        self.canvas.setLineWidth(1.2)
        self.canvas.line(MARGIN+3.5, H-34, MARGIN+6, H-37)
        self.canvas.line(MARGIN+6, H-37, MARGIN+10.5, H-31.5)
        self.text('BRIEFREADY  /  TEAM CRASHOUT', MARGIN + 20, 28.5, 240, 8.6, 11, GREEN, self.bold)
        self.canvas.setFont(self.body, 9)
        self.canvas.setFillColor(MUTED)
        self.canvas.drawRightString(W-MARGIN, H-37.5, name)
        self.rule(MARGIN, W-MARGIN, 52)

    def finish(self):
        self.rule(MARGIN, W-MARGIN, H-42)
        self.canvas.setFillColor(MUTED)
        self.canvas.setFont(self.body, 8.8)
        self.canvas.drawString(MARGIN, 26, 'CodeElitePune · Round 2 · 7 December 2026')
        self.canvas.drawRightString(W-MARGIN, 26, f'{self.page} / 5')
        self.canvas.showPage()

    def heading(self, label, title, subtitle):
        self.label(label, MARGIN, 75)
        y = self.title(title, y=92)
        return self.text(subtitle, MARGIN, y+10, BODY-5, 11.2, 16, MUTED) + 17

    def picture(self, path, x, y, w, max_h, crop=None):
        with Image.open(path) as source:
            if crop is not None and not (0 <= crop[0] < crop[2] <= source.width and 0 <= crop[1] < crop[3] <= source.height):
                raise ValueError('Screenshot crop must lie inside the captured image.')
            image = source.crop(crop) if crop is not None else source.copy()
        reader = ImageReader(image)
        iw, ih = reader.getSize()
        scale = min((w-2)/iw, (max_h-2)/ih)
        width, height = iw*scale, ih*scale
        self.box(x, y, w, height+2, WASH, LINE, radius=5)
        self.canvas.drawImage(reader, x+(w-width)/2, H-y-height-1, width, height, mask='auto')
        return y+height+2

    def opening(self):
        self.start('Working project', 'working')
        self.box(MARGIN, 73, BODY, 242, INK, radius=15)
        self.label('Round 2 project report', MARGIN+22, 96, BODY-44, LIME)
        self.title('BriefReady', MARGIN+21, 116, BODY-42, 57, white)
        self.text('Check what a client request actually commits you to.', MARGIN+23, 188, BODY-58, 19, 27, white)
        self.text('A source-linked brief, builder checklist and questions for freelancers and small studios.',
                  MARGIN+23, 240, BODY-97, 12, 17, HexColor('#D6E5D7'))

        product_label = ('Open the working app' if self.args.app_url else 'Live URL pending release check')
        links = [(product_label, self.args.app_url), ('Browse the source', self.tree)]
        cw = (BODY-12)/2
        for i, (label, url) in enumerate(links):
            x = MARGIN+i*(cw+12)
            self.box(x, 332, cw, 68, LIME if i == 0 else WASH, LINE if i else None)
            self.label('Start here' if i == 0 else 'Source and setup', x+13, 344, cw-26)
            self.text(escape(label), x+13, 362, cw-26, 14.3, 18, INK, self.bold)
            if url:
                self.canvas.linkURL(url, (x, H-400, x+cw, H-332), relative=0)
        if self.args.app_url:
            self.text(self.link(self.args.app_url, self.args.app_url), MARGIN, 408, BODY, 9.6, 12)

        y = self.title('Try your own request', y=439, size=28)
        instructions = [
            ('Paste and review', 'Open the app, paste an unfamiliar client message and choose Review request.'),
            ('Follow the evidence', 'Select a record to find the original words. Open Questions to see what needs a client answer.'),
            ('Edit and copy', 'Edit a scope line. Copy the brief, checklist or question to see how the edit is attributed.'),
        ]
        for i, (lead, detail) in enumerate(instructions, 1):
            y += 10
            self.box(MARGIN, y, 21, 22, LIME, radius=6)
            self.text(str(i), MARGIN+8, y+4, 10, 9.5, 12, INK, self.bold)
            y = self.text(f'<b>{lead}.</b> {detail}', MARGIN+32, y+2, BODY-32, 11.3, 16)

        self.rule(MARGIN, W-MARGIN, 647)
        self.label('Participant', MARGIN, 663, 220)
        self.text('Junaid Ahamed · Crashout (solo entry)', MARGIN, 683, 242, 11, 15)
        self.label('Release reference', MARGIN+266, 663, 230)
        link_label = (self.args.revision[:12] if self.args.revision else 'Repository main branch')
        self.text(self.link(link_label, self.tree), MARGIN+266, 683, 230, 11, 15)
        self.text('Worked example on page 2. Round 3 commitments on page 5.', MARGIN, 721, BODY, 10.1, 14, MUTED)
        self.finish()

    def worked(self):
        self.start('Worked example', 'worked')
        y = self.heading('Live booking check', 'One sentence changes the review',
                         'Both fictional messages went through the ordinary Adaption API and verification route.')
        self.box(MARGIN, y, BODY, 62, WASH, LINE)
        self.label('Original client request', MARGIN+12, y+9, BODY-24)
        self.text('“'+BOOKING+'”', MARGIN+12, y+25, BODY-24, 11, 15)
        y += 73

        self.box(MARGIN, y, BODY, 39, LIME)
        self.text('<b>Added sentence</b>  “Only staff can confirm a place.”', MARGIN+12, y+10, BODY-24, 12, 17)
        y += 51
        cw = (BODY-12)/2
        for i, (label, headline, detail) in enumerate([
            ('Original request', '4 confirmed · 2 illustrations', 'The neutral question asks what happens after Book. The examples show staff approval and instant reservation.'),
            ('With staff-only authority', '5 confirmed · 0 illustrations', 'Staff authority is sourced and instant reservation disappears. The launch date remains open.'),
        ]):
            x = MARGIN+i*(cw+12)
            self.box(x, y, cw, 97, white, LINE)
            self.label(label, x+12, y+10, cw-24)
            self.text(headline, x+12, y+26, cw-24, 13, 17, INK, self.bold)
            self.text(detail, x+12, y+47, cw-24, 10.4, 14.6)
        y += 109
        self.text('<b>What stayed sourced.</b> Online class booking, 12 places per class, client-supplied photos and no payments at launch.',
                  MARGIN, y, BODY, 11, 15)
        y += 39
        if self.args.screenshot:
            y = self.picture(self.args.screenshot, MARGIN, y, BODY, 226, self.args.screenshot_crop)
            screenshot_url = self.evidence_blob+'docs/08-release/evidence/desktop-booking-review.png'
            y = self.text('Figure 1. The booking review with its highlighted source. '+self.link('Full capture', screenshot_url),
                          MARGIN, y+7, BODY, 9, 12, MUTED)
        else:
            self.box(MARGIN, y, BODY, 70, INK)
            self.label('First client question', MARGIN+12, y+12, BODY-24, LIME)
            y = self.text('“What should happen immediately after someone presses Book?”', MARGIN+12, y+31, BODY-24, 12, 16, white) + 29
            y = self.text('The selected record opens its source clause and either illustration remains hypothetical. The checklist keeps the launch date as To be confirmed.',
                          MARGIN, y, BODY, 11, 16, MUTED)
        if self.args.booking_capture:
            capture = json.loads(self.args.booking_capture.read_text(encoding='utf-8-sig'))
            original = capture['first']['latencyMs'] / 1000
            amended = capture['amended']['latencyMs'] / 1000
            self.text(f'Signed-out production reviews took {original:.1f} s and {amended:.1f} s. A separate undecided-payment canary stayed Unclear.',
                      MARGIN, y+13, BODY, 9.4, 13, MUTED)
        self.finish()

    def features(self):
        self.start('Completed features', 'features')
        y = self.heading('Proposal crosswalk', 'What runs in Round 2',
                         'The ten proposal features are reachable through one paste, review and export workflow.')
        rows = [
            ('Paste and preserve source', 'One text input keeps the submitted wording in the review, including line breaks.', 'src/ui/App.tsx'),
            ('Extract explicit scope', 'Typed candidates capture work, constraints, responsibilities, exclusions and milestones.', 'src/server/extract.ts'),
            ('Show three scope states', 'Confirmed, Unclear and Missing use words and symbols alongside color.', 'src/ui/ReviewPanel.tsx'),
            ('Trace every sourced record', 'Select a record to highlight the original quote and its governing clause. Missing items explain their consequence.', 'src/core/evidence.ts'),
            ('Check commitment', 'Context can turn a candidate promise into an unresolved decision, scoped exclusion or guarded task.', 'src/core/verify.ts'),
            ('Make vague wording visible', 'Vague qualities and timing stay attached to the phrases that made them unclear.', 'src/core/verify.ts'),
            ('Edit and restore', 'Keep user changes attributed. A stronger quantity becomes a user note and the active checklist quantity stays open.', 'src/core/projections.ts'),
            ('Rank questions and options', 'Order by affected builder work. Offer two compatible examples only when a meaningful fork remains.', 'src/core/decisions.ts'),
            ('Copy four outputs', 'Copy the brief, builder checklist, all questions or a single question. Clipboard failure opens selectable text.', 'src/ui/ReviewPanel.tsx'),
            ('Recover from failed review', 'Retry with the existing draft. A failed or superseded review cannot be copied.', 'src/server/api.ts'),
        ]
        self.rule(MARGIN, W-MARGIN, y)
        for i, (feature, detail, path) in enumerate(rows, 1):
            self.text(str(i).zfill(2), MARGIN+4, y+10, 25, 10, 13, GREEN, self.code)
            heading_end = self.text(escape(feature), MARGIN+38, y+9, 166, 11, 14, INK, self.bold)
            detail_bottom = self.text(detail, MARGIN+216, y+9, BODY-219, 10.2, 13.3)
            feature_bottom = self.text(self.link('Implementation', self.blob+path), MARGIN+38, heading_end+4, 166, 8.3, 10, MUTED)
            y = max(y+52, detail_bottom+8, feature_bottom+8)
            self.rule(MARGIN, W-MARGIN, y)
        self.text('Source, reviewed records and copied text refer to the same request revision.', MARGIN, y+12, BODY, 9.8, 14, MUTED)
        self.finish()

    def architecture(self):
        self.start('Implementation and evidence', 'architecture')
        y = self.heading('Technical decisions', 'The client’s words govern scope',
                         'The model proposes structured records. Application code sets their final status and controls what can be copied.')
        boxes = [
            ('1', 'Browser', 'React, TypeScript, Vite', 'Paste a request and keep the current review in tab memory.'),
            ('2', 'Model call', 'Node + Adaption', 'Use GLM-5.3-Flash with strict JSON Schema and a bounded request.'),
            ('3', 'Evidence check', 'TypeScript verifier', 'Locate exact source spans, apply scope and reject conflicts.'),
            ('4', 'Copy', 'Shared projections', 'Build the brief, checklist and ranked questions from checked records.'),
        ]
        cw = (BODY-27)/4
        for i, (num, title, stack, detail) in enumerate(boxes):
            x = MARGIN+i*(cw+9)
            self.box(x, y, cw, 114, LIME if i == 2 else WASH, None if i == 2 else LINE)
            self.label(num, x+9, y+9, cw-18)
            self.text(title, x+9, y+23, cw-18, 11.8, 15, INK, self.bold)
            self.text(escape(stack), x+9, y+42, cw-16, 8.6, 10.7, GREEN, self.bold)
            self.text(detail, x+9, y+59, cw-18, 9.6, 12.3)
        y += 129
        notes = [
            ('The difficult case', '“Pay online” is a valid quote in “We haven’t decided whether customers can pay online.” The quote-only replay exported payment as committed. Clause verification kept the booking task and left payment open.'),
            ('Change from Round 1', 'The proposal planned OpenAI. The build uses Adaption after the configured account passed the structured-output canaries. GLM-5.3-Flash with reasoning disabled powered the signed-out booking comparison.'),
            ('Failure and privacy', 'The server bounds work in flight and keeps the key server-side. A malformed candidate or unlocatable claim can withhold the entire review for retry. The app sends the paste to Adaption only on review and disables completion storage for retrieval. Provider processing terms still apply.'),
            ('Known limit', 'The verifier checks candidate claims with English clause rules and source anchors. A model can omit a requirement altogether. Review the original before using exported wording as a quote or scope agreement.'),
        ]
        for label, detail in notes:
            self.label(label, MARGIN, y)
            y = self.text(detail, MARGIN, y+13, BODY, 10.5, 14.6) + 10

        self.rule(MARGIN, W-MARGIN, y)
        y += 11
        self.label('Evaluation observed so far', MARGIN, y)
        y = self.text('<b>288 / 288</b> faithful cases passed over 48 authored scoped meanings. <b>864 / 864</b> candidate changes stayed off committed scope. All nine seeded faults were caught across eight offline mutations and one isolated browser mutation.',
                      MARGIN, y+14, BODY, 10.5, 14.7) + 8
        y = self.text(escape(self.args.development_results), MARGIN, y+2, BODY, 10.2, 14.2) + 5
        y = self.text(escape(self.args.browser_results), MARGIN, y+2, BODY, 10.2, 14.2) + 5
        self.text(self.link('Run logs and reproduction commands', self.evidence_blob+LEDGER) + '  ·  '
                  + self.link('Provider terms', 'https://adaptionlabs.ai/terms-of-service'), MARGIN, y+5, BODY, 9.3, 13)
        self.finish()

    def declarations(self):
        self.start('Round 3 declarations', 'declarations')
        y = self.heading('Three improvements', 'What we will prove in Round 3',
                         'If admitted to Round 3, use the submitted Round 2 revision as the before-state for each check.')
        declarations = [
            ('Detect conflicting stakeholder instructions',
             'Round 2 checks a candidate against the source. It has no speaker-linked conflict record.',
             'Paste competing booking instructions from a studio manager and programme lead, then reverse their order. Both quotes and speakers stay visible, authority remains open, and neither workflow reaches the committed checklist.'),
            ('Rank several ambiguities by what they change',
             'Round 2 counts directly affected builder lines.',
             'Compare booking approval with an undecided accent colour. Booking comes first even if the colour appears first in the message. The review shows the affected work, and a task reachable through two dependencies is counted once.'),
            ('Incorporate a client reply into one decision',
             'Round 2 supports manual edits with attribution.',
             'Attach “After Book, show a pending request. Reserve a place only when staff approve it.” to the booking question. Its evidence points to the reply. Capacity and the exclusion still cite the original request, and the colour and launch date remain open.'),
        ]
        for i, (title, current, test) in enumerate(declarations, 1):
            self.box(MARGIN, y, BODY, 120, WASH, LINE)
            self.box(MARGIN+13, y+13, 21, 22, LIME, radius=6)
            self.text(str(i), MARGIN+21, y+17, 10, 9.4, 12, INK, self.bold)
            self.text(title, MARGIN+43, y+13, BODY-57, 13.2, 17.8, INK, self.bold)
            p = self.text(escape(current), MARGIN+43, y+35, BODY-57, 10, 13.8, MUTED)
            self.text('<b>Acceptance.</b> '+escape(test), MARGIN+43, p+6, BODY-57, 10.1, 13.7)
            y += 129

        self.label('Team, tools and reused work', MARGIN, y+2)
        y = self.text('Junaid Ahamed is the sole participant and team lead. He directed the roadmap and build, chose to use Adaption credits and specified the release account. Codex assisted with implementation, testing and release preparation. Claude assisted with the archived Round 1 proposal.',
                      MARGIN, y+18, BODY, 10.4, 14.3) + 9
        y = self.text('Round 2 reuses the Round 1 design and worked example and the pre-build roadmap, fixtures and scorer. The product uses React, TypeScript, Vite, Node.js, Lucide, Adaption and Vercel. The PDF uses ReportLab. Evaluation uses fictional inputs, Node tests and Playwright. The repository records dependencies and licences.',
                      MARGIN, y, BODY, 10.4, 14.3) + 7
        self.text(self.link('Round 1 proposal and provenance', REPO+'/blob/main/docs/02-round-1-proposal/BriefReady_Round1_Crashout.md') + '  ·  ' +
                  self.link('Round 2 evidence index', REPO+'/tree/'+self.args.release_ref+'/docs/08-release'), MARGIN, y, BODY, 9.3, 13)
        self.finish()

    def build(self):
        self.opening()
        self.worked()
        self.features()
        self.architecture()
        self.declarations()
        self.canvas.save()


def public_url(value):
    parsed = urlsplit(value)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.query or parsed.fragment:
        raise ValueError('Use a plain public HTTPS URL.')
    return value


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--app-url', type=public_url)
    parser.add_argument('--revision', help='Pinned Git commit or release tag')
    parser.add_argument('--release-ref', default='main', help='Git ref containing the published evidence packet')
    parser.add_argument('--screenshot', type=Path, help='Screenshot using the fictional booking example')
    parser.add_argument('--booking-capture', type=Path, help='Signed-out booking pair timing trace')
    parser.add_argument('--screenshot-crop', type=int, nargs=4, metavar=('LEFT', 'TOP', 'RIGHT', 'BOTTOM'),
                        help='Crop the captured screenshot to the source and active decision')
    parser.add_argument('--development-results', default='The sealed comparison and independent participant outcomes remain unmeasured. The offline fixture rates apply only to the tested grammar.')
    parser.add_argument('--browser-results', default='The live API canaries used fictional inputs. Provider tariff and per-run latency vary by request.')
    parser.add_argument('--output', type=Path, default=Path(__file__).with_name('BriefReady_Round2_Crashout.pdf'))
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    Packet(args).build()


if __name__ == '__main__':
    main()
