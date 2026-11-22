"""Renders every screen as flat HTML, so the UI can be looked at.

The app itself is JavaScript against a live API, which means seeing it
normally takes a server and an account. This writes the same markup the
views produce, with representative content, against the real stylesheet.
What you see here is what the CSS does.

    python tools/make-preview.py
"""

import io
import os
import shutil

OUT = r'C:\Users\USER\Downloads\traumacompendium-preview\account'
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MARK = '''<svg class="mark" viewBox="0 0 32 32" aria-hidden="true">
<circle cx="16" cy="16" r="16" fill="currentColor"/>
<g transform="translate(7.68 6.69) scale(.69333)" fill="var(--canvas)">
<path d="M12 13.4C9.6 13.4 7 11.6 6.4 8.2c-.1-.6.4-1.1 1-1 3.4.6 5.2 3.2 5.2 5.6v.6z"/>
<path d="M12 13.4c2.4 0 5-1.8 5.6-5.2.1-.6-.4-1.1-1-1-3.4.6-5.2 3.2-5.2 5.6v.6z"/>
<path d="M12 12.6v6.2" stroke="var(--canvas)" stroke-width="1.9" stroke-linecap="round" fill="none"/>
</g></svg>'''


def bar():
    return f'''<header class="bar"><div class="bar__in">
<a class="brand" href="#">{MARK}<span class="brand__name">TraumaCompendium</span></a>
<nav class="bar__nav">
<a href="#" aria-current="page">{ico('learn')}<span>Learn</span></a>
<a href="#">{ico('journal')}<span>Journal</span></a>
<a href="#">{ico('track')}<span>Track</span></a>
<a href="#">{ico('profile')}<span>Profile</span></a></nav>
<button class="leave">{ico('logout')}<span class="leave__label">Logout</span></button>
</div></header>'''


def tabs(active='Learn'):
    cells = ''.join(
        f'<a class="tab" href="#"{" aria-current=\"page\"" if n == active else ""}>'
        f'{ico(n.lower())}<span>{n}</span></a>'
        for n in ['Learn', 'Journal', 'Track', 'Profile'])
    return f'<nav class="tabs">{cells}</nav>'


def field(label, value='', hint='', kind='text', placeholder=''):
    h = f'<p class="field__hint">{hint}</p>' if hint else ''
    return (f'<div class="field"><label>{label}</label>'
            f'<input type="{kind}" value="{value}" placeholder="{placeholder}">{h}</div>')


BAR = '<div class="progress is-on"><span style="width:62%"></span></div>'


def doc(title, body, chrome=True):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="../css/app.css">
</head><body>{BAR if 'class="bar"' in body else ''}{body}</body></html>'''



RINGS = ("""<svg class="canopy__rings" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<circle cx="352" cy="28" r="52"/><circle cx="392" cy="104" r="88"/>
<circle cx="296" cy="184" r="34"/><circle cx="32" cy="156" r="64"/></svg>""")

CURVE = ''


def canopy(title, lede=''):
    sub = f'<p class="lede">{lede}</p>' if lede else ''
    return (f'<header class="canopy">{RINGS}'
            f'<div class="shell"><h1>{title}</h1>{sub}</div>{CURVE}</header>')


def ring(pct, label, sub):
    import math
    r = 28
    c = 2 * math.pi * r
    return (f'<div class="meter"><div class="meter__ringwrap">'
            f'<svg class="meter__ring" viewBox="0 0 68 68" aria-hidden="true">'
            f'<circle class="meter__track" cx="34" cy="34" r="{r}"/>'
            f'<circle class="meter__fill" cx="34" cy="34" r="{r}" stroke-dasharray="{c * pct / 100:.1f} {c:.1f}"/>'
            f'</svg><span class="meter__pct">{pct}%</span></div>'
            f'<div><p class="meter__label">{label}</p><p class="meter__sub">{sub}</p></div></div>')


MOUTHS = ['M10 21.5 Q15 17 20 21.5', 'M10 20.8 Q15 18.4 20 20.8', 'M10 20 H20',
          'M10 19.4 Q15 21.6 20 19.4', 'M10 18.8 Q15 23 20 18.8']


def face(score):
    return (f'<svg class="scale__face" viewBox="0 0 30 30" aria-hidden="true">'
            f'<circle cx="15" cy="15" r="12.2"/>'
            f'<circle class="eye" cx="11.2" cy="12.4" r="1.35"/>'
            f'<circle class="eye" cx="18.8" cy="12.4" r="1.35"/>'
            f'<path d="{MOUTHS[score - 1]}"/></svg>')


LOCKUP = ("""<div class="lockup"><svg class="mark" viewBox="0 0 32 32" aria-hidden="true">
<circle cx="16" cy="16" r="16" fill="currentColor"/>
<g transform="translate(7.68 6.69) scale(.69333)" fill="var(--surface)">
<path d="M12 13.4C9.6 13.4 7 11.6 6.4 8.2c-.1-.6.4-1.1 1-1 3.4.6 5.2 3.2 5.2 5.6v.6z"/>
<path d="M12 13.4c2.4 0 5-1.8 5.6-5.2.1-.6-.4-1.1-1-1-3.4.6-5.2 3.2-5.2 5.6v.6z"/>
<path d="M12 12.6v6.2" stroke="var(--surface)" stroke-width="1.9" stroke-linecap="round" fill="none"/>
</g></svg><span>TraumaCompendium</span></div>""")



ICON = {
    'learn': ['M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z', 'M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z'],
    'journal': ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h6', 'M9 16h4'],
    'track': ['M3 13h3l2.5-6 3.5 12 3-9 2 3h4'],
    'profile': ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
    'logout': ['M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3', 'M15.5 15.5 19 12l-3.5-3.5', 'M19 12H9'],
    'arrow': ['M5 12h13', 'M12.5 6.5 19 12l-6.5 5.5'],
    'spark': ['M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3 10.1 12.8 4.5 10.9 10.1 9z'],

    'shield': ['M12 3.5 19 6v5.5c0 4-3 7.3-7 9-4-1.7-7-5-7-9V6z'],
    'clock': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7.5V12l3 1.8'],
}


SOLID = {
    'check': {
        'body': ['M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2z'],
        'mark': ['M7.7 12.3 10.6 15.2 16.3 9.2'],
        'width': 2.3,
    },
    'badge': {
        'body': ['M8.4 14.9 6.3 21.9l4-1.9L12 21.7l1.7-1.7 4 1.9-2.1-7z',
                 'M12 2.3a7.1 7.1 0 1 0 0 14.2 7.1 7.1 0 0 0 0-14.2z'],
        'mark': ['M9.1 9.5 11.2 11.6 14.9 7.6'],
        'width': 2,
    },
}


def ico(name):
    if name in SOLID:
        spec = SOLID[name]
        body = ''.join('<path d="%s" fill="currentColor" stroke="none"/>' % d for d in spec['body'])
        mark = ''.join(
            '<path d="%s" fill="none" stroke="var(--icon-knockout, #fff)" stroke-width="%s"'
            ' stroke-linecap="round" stroke-linejoin="round"/>' % (d, spec['width'])
            for d in spec['mark'])
        return ('<svg class="icon icon--solid" viewBox="0 0 24 24" aria-hidden="true">%s%s</svg>'
                % (body, mark))

    paths = ''.join('<path d="%s"/>' % d for d in ICON[name])
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">%s</svg>' % paths


def tile(name, value, label):
    return ('<div class="tile"><span class="tile__icon">%s</span>'
            '<span class="tile__n">%s</span><span class="tile__label">%s</span></div>'
            % (ico(name), value, label))


FOCUS = ("""<button class="focus"><span class="focus__rings"></span>
<span class="focus__body"><span class="focus__kicker">Continue learning</span>
<span class="focus__title">Self Awareness</span>
<span class="focus__meta">7 of 18 lessons completed</span>
<span class="focus__track"><span class="focus__fill" style="width:39%"></span></span></span>
<span class="focus__go">""" + ico('arrow') + """</span></button>""")


WEEK_DAYS = [('M', 3.2), ('T', 2.0), ('W', None), ('T', 4.0), ('F', 3.6), ('S', 4.4), ('S', 3.0)]

WEEK = ''.join(
    ('<div class="week__day week__day--none"><div class="week__bar"></div>'
     '<span class="week__label">%s</span></div>' % d)
    if v is None else
    ('<div class="week__day"><div class="week__bar">'
     '<span class="week__fill" style="height:%d%%"></span></div>'
     '<span class="week__label">%s</span></div>' % (round(v / 5 * 100), d))
    for d, v in WEEK_DAYS)


SCREENS = {}

# ------------------------------------------------------------------ gate

SCREENS['sign-in'] = ('Sign in', doc('Sign in', f'''
<div class="gate"><div class="gate__card">
{LOCKUP}
<h1>Welcome back</h1>
<p class="gate__lede">A private, unhurried place to understand what happened and to steady yourself.</p>
<form>
{field('Email or phone', 'grace@example.org', kind='text')}
{field('Password', '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022', kind='password')}
<label class="check"><input type="checkbox"><span><strong>Stay signed in</strong><small>The choice stays on this device and is never sent to us.</small></span></label>
<button class="btn btn--amber btn--full">Sign in</button>
</form>
<div class="gate__foot"><button class="linkish">Forgot your password?</button><button class="linkish">Create account</button></div>
<div class="gate__lang"><select><option>English</option><option>Naij\u00e1</option><option>Hausa</option><option>Yor\u00f9b\u00e1</option><option>Igbo</option><option>Kiswahili</option><option>Fran\u00e7ais</option><option>\u0627\u0644\u0639\u0631\u0628\u064a\u0629</option></select></div>
</div></div>''', False))

SCREENS['lock'] = ('The PIN lock', doc('Locked', f'''
<div class="gate"><div class="gate__card">
{LOCKUP}
<h1>Welcome back</h1>
<p class="gate__lede">The app asks for your PIN when you come back</p>
<form>
{field('Enter your PIN', '\u2022\u2022\u2022\u2022\u2022\u2022', kind='password')}
<button class="btn btn--amber btn--full">Enter your PIN</button>
</form>
<div class="gate__foot"><button class="linkish">Sign out</button></div>
</div></div>''', False))

SCREENS['lock-wait'] = ('Locked, guessing slowed', doc('Locked', f'''
<div class="gate"><div class="gate__card">
{LOCKUP}
<h1>Welcome back</h1>
<p class="gate__lede">The app asks for your PIN when you come back</p>
<form>
<div class="field"><label>Enter your PIN</label><input type="password" value="" aria-invalid="true">
<p class="field__error">That did not match.</p></div>
<p class="field__error">Too many tries The pad will accept a PIN again in 30s.</p>
<button class="btn btn--amber btn--full" disabled>Enter your PIN</button>
</form>
<div class="gate__foot"><button class="linkish">Sign out</button></div>
</div></div>''', False))

# ------------------------------------------------------------------ learn

LEVELS = [
    (1, 'Understanding Trauma', 'What trauma is, what causes it, and why two people meet the same event differently.', 'Completed', 'badge'),
    (2, 'Self Awareness', 'Recognising your own responses without judging them.', '7 of 18 lessons completed', 'go'),
    (3, 'Regulation and Stabilisation', 'Practical ways to settle the body when it will not settle itself.', 'Completed', 'done'),
    (4, 'Relationships and Reconnection', 'Trust, boundaries, and finding your way back to other people.', 'Not started', 'go'),
    (5, 'Growth and Resilience', 'What is built afterwards, and how it holds.', 'Not started', 'go'),
    (6, 'Advanced Healing and Leadership', 'For those going on to hold the work for others.', 'Not started', 'go'),
]

MARK = {
    'badge': '<span class="level__badge">' + ico('badge') + '</span>',
    'done': '<span class="level__done">' + ico('check') + '</span>',
    'go': '<span class="level__go">' + ico('arrow') + '</span>',
}

PCT = {1: 100, 2: 39, 3: 100, 4: 0, 5: 0, 6: 0}

rows = ''.join(f'''<li><button class="level">
<span class="level__n">{n:02d}</span>
<span class="level__body"><span class="level__name">{name}</span>
<span class="level__note">{note}</span>
<span class="level__track"><span class="level__fill" style="width:{PCT[n]}%"></span></span>
<span class="level__state">{state}</span></span>
{MARK[badge]}
</button></li>''' for n, name, note, state, badge in LEVELS)

SCREENS['learn'] = ('Learn', doc('Learn', f'''{bar()}<main>
<div class="page">{canopy("Welcome back", "Take gentle steps today")}<div class="shell">
{FOCUS}
<div class="tiles">{tile('spark', '26', 'Completed')}{tile('badge', '1', 'Badges')}{tile('clock', '73', 'Up next')}</div>
{ring(26, "26 of 99 lessons completed", "No pace to keep up with")}
<ul class="levels">{rows}</ul>
<div class="note"><h3>No pace to keep up with</h3><p>One lesson a week is enough. Progress stays where you left it.</p></div>
</div></div></main>{tabs('Learn')}'''))

LESSONS = [
    ('What happened is not who you are', 'Separating the event from the self'),
    ('How the body remembers', 'Why a smell can undo an afternoon'),
    ('Two people, one event', 'Why responses differ, and why that is not weakness'),
    ('Naming without reliving', 'Language that does not drag you back'),
]

lrows = ''.join(f'''<li><button class="lesson-row"><span class="lesson-row__n">{i}</span>
<span class="lesson-row__body"><span class="lesson-row__title">{t}</span>
<span class="lesson-row__sub">{s}</span></span>{'<span class="chip">EN</span>' if i == 3 else ''}</button></li>'''
                 for i, (t, s) in enumerate(LESSONS, 1))

SCREENS['level'] = ('One level', doc('Level', f'''{bar()}<main>
<div class="page"><div class="shell"><button class="back">Back</button></div>{canopy("Understanding Trauma", "7 of 18 lessons completed")}<div class="shell">
<ol class="lessons">{lrows}</ol>
</div></div></main>{tabs('Learn')}'''))

SCREENS['lesson'] = ('The reader', doc('Lesson', f'''{bar()}<main>
<div class="page"><div class="shell">
<div class="reader__bar"><button class="back">Back</button><button class="btn btn--quiet btn--small">A</button></div>
<article class="reader">
<header><p class="kicker">Lesson 3</p><h1>How the body remembers</h1>
<p class="lede">Why a smell can undo an afternoon</p></header>
<div class="listen"><p class="listen__label"><strong>Listen to this lesson</strong></p>
<audio controls preload="none"></audio></div>
<div class="reader__body">
<p>The body keeps its own record. Long after an event has been explained, understood and even forgiven, the shoulders still rise at a particular sound.</p>
<h2>Why this happens</h2>
<p>The part of the brain that stores danger does not store dates. It stores patterns, and it is faster than thought by design, because the thing it was built for did not leave time for thought.</p>
<ul><li>A sound, a smell, a time of day</li><li>A tone of voice that belonged to somebody else</li><li>A room that is the wrong shape</li></ul>
<blockquote>Noticing the pattern is not the same as reliving it. You can name a thing from a distance.</blockquote>
<p>This is why steadying the body comes before understanding the story. A settled body can afford to remember.</p>
</div>
<div class="note"><h3>Lesson</h3><p>Your body is not betraying you. It is doing the job it was given, with information that is out of date.</p></div>
<section class="scripture"><h2>Scripture</h2>
<article class="verse">
<blockquote><p class="verse__passage">He heals the brokenhearted and binds up their wounds.</p>
<footer><cite class="verse__ref">Psalm 147:3</cite><span class="verse__translation">World English Bible</span></footer></blockquote>
<p class="verse__commentary">Written to people in exile, not to people who were fine.</p>
<div class="verse__part"><h3>Reflection</h3>
<ul><li>Where in your body did you notice that?</li><li>What would binding up look like today?</li></ul></div>
<div class="verse__care"><h3>Handle with care</h3>
<p>This passage has been used to hurry people past grief. It is not asking you to be finished.</p></div>
<div class="verse__part verse__part--prayer"><h3>Prayer</h3>
<p>Be near to what is still sore, and unhurried with it.</p>
<p class="quiet">Yours to use, adapt, or skip.</p></div>
</article></section>
<p class="quiet">There is no timer here. If anything feels like too much, close it and come back.</p>
<div class="actions"><button class="btn btn--amber">Mark understood</button><button class="btn btn--quiet">Take the quiz</button></div>
</article></div></div></main>{tabs('Learn')}'''))

OPTIONS = [
    ('Because the brain stores danger as patterns, not as dates', True),
    ('Because the memory was never properly formed', False),
    ('Because the body is trying to warn other people', False),
]

opts = ''.join(f'<label class="option"><input type="radio" name="q1"{" checked" if c else ""}><span>{txt}</span></label>'
               for txt, c in OPTIONS)

SCREENS['quiz'] = ('The questions', doc('Quiz', f'''{bar()}<main>
<div class="page"><div class="shell"><button class="back">Back to the lesson</button></div>{canopy("Lesson questions", "Take your time. There are no penalties and no one else sees this.")}<div class="shell">
<form class="quiz">
<fieldset class="question"><legend><span class="kicker">Question 1 of 3</span>
<span>Why can a smell bring back a feeling so quickly?</span></legend>{opts}</fieldset>
<fieldset class="question"><legend><span class="kicker">Question 2 of 3</span>
<span>What comes first, steadying the body or understanding the story?</span></legend>
<label class="option"><input type="radio" name="q2"><span>Understanding the story</span></label>
<label class="option"><input type="radio" name="q2"><span>Steadying the body</span></label></fieldset>
<p class="quiet">Your score is never shown to anyone else and nothing depends on it.</p>
<div class="actions"><button class="btn btn--amber">Submit answers</button></div>
</form></div></div></main>{tabs('Learn')}'''))

SCREENS['quiz-result'] = ('After the questions', doc('Result', f'''{bar()}<main>
<div class="page">{canopy("Questions complete", "3 of 3 answers matched")}<div class="shell">
<div class="score"><strong>100%</strong></div>
<p>This has settled in well. Carry what is useful and leave the rest.</p>
<p class="quiet">Your score is never shown to anyone else and nothing depends on it.</p>
<div class="actions"><button class="btn btn--amber">Back to the lesson</button><button class="btn btn--quiet">Try the questions again</button></div>
</div></div></main>{tabs('Learn')}'''))

# ------------------------------------------------------------------ journal

ENTRIES = [
    ('12 November 2026', 'The thing about Tuesdays', 'I noticed today that Tuesdays are harder and I do not know why yet. Writing it down so I can see whether it is a pattern or just this week.'),
    ('9 November 2026', 'Reflection \u2014 9 November', 'Slept properly for the first time in a while. Nothing else to report, which feels like something to report.'),
    ('4 November 2026', 'For whoever reads this later', 'Probably only me. That is fine. I wanted somewhere the words could go that was not a person.'),
]

erows = ''.join(f'''<li><button class="entry"><span class="entry__date">{d}</span>
<span class="entry__title">{t}</span><span class="entry__peek">{p}</span></button></li>'''
                for d, t, p in ENTRIES)

SCREENS['journal'] = ('Journal', doc('Journal', f'''{bar()}<main>
<div class="page">{canopy("My journal", "A private space for your thoughts")}<div class="shell">
<div class="toolbar"><input class="search" type="search" placeholder="Search your entries"><button class="btn btn--amber">New entry</button></div>
<ul class="entries">{erows}</ul>
</div></div></main>{tabs('Journal')}'''))

SCREENS['journal-write'] = ('Writing', doc('New entry', f'''{bar()}<main>
<div class="page"><div class="shell"><button class="back">Back</button></div>{canopy("New entry", "Take all the time you need. There are no word counts here.")}<div class="shell">
<form>
{field('Title your reflection (optional)', 'The thing about Tuesdays')}
<div class="field"><label>Entry content</label>
<textarea rows="12">I noticed today that Tuesdays are harder and I do not know why yet. Writing it down so I can see whether it is a pattern or just this week.</textarea></div>
<p class="quiet">This entry is visible only to you. You can edit or delete it at any time.</p>
<div class="actions"><button class="btn btn--amber">Save</button><button class="btn btn--quiet">Cancel</button><button class="btn btn--danger">Delete</button></div>
</form></div></div></main>{tabs('Journal')}'''))

# ------------------------------------------------------------------ mood

SCALE = [(1, 'Tender', 'Heavy'), (2, 'Low', 'Hazy'), (3, 'Neutral', 'Still'), (4, 'Steady', 'Settled'), (5, 'Bright', 'Warm')]
picks = ''.join(f'''<button class="scale__pick{' is-on' if n == 4 else ''}">
{face(n)}<span class="scale__label">{l}</span><span class="scale__caption">{c}</span></button>'''
                for n, l, c in SCALE)

TAGS = ['Calm', 'Grounded', 'Reflective', 'Hopeful', 'Connected', 'Tired', 'Tense', 'Anxious', 'Overwhelmed', 'Numb', 'Restless', 'Irritable']
tagbtns = ''.join(f'<button class="tag{" is-on" if t in ("Grounded", "Tired") else ""}">{t}</button>' for t in TAGS)

FREQ = [('Tired', 9), ('Grounded', 7), ('Anxious', 5), ('Calm', 4), ('Reflective', 2)]
bars = ''.join(f'''<li><span class="bars__label">{t}</span>
<span class="bars__track"><span style="width:{round(c / 9 * 100)}%"></span></span>
<span class="bars__n">{c}</span></li>''' for t, c in FREQ)

CHECKS = [
    ('12 November 2026, 21:14', 'Steady (4/5)', 'Grounded \u00b7 Tired', 'Long day but it held together.'),
    ('11 November 2026, 08:02', 'Low (2/5)', 'Anxious', ''),
    ('10 November 2026, 22:40', 'Neutral (3/5)', 'Reflective \u00b7 Calm', 'Nothing much. That is alright.'),
]
checks = ''.join(f'''<li><div><span class="checkins__when">{w}</span>
<span class="checkins__score">{s}</span><span class="checkins__tags">{t}</span>
{f'<p class="checkins__note">{n}</p>' if n else ''}</div><button class="icon-btn">\u00d7</button></li>'''
                 for w, s, t, n in CHECKS)

SCREENS['track'] = ('Track', doc('Track', f'''{bar()}<main>
<div class="page">{canopy("Gentle check in", "There are no negative emotions here, only information.")}<div class="shell">
<form><h2>How are you right now?</h2>
<p class="quiet">There are no wrong answers. Every state is information.</p>
<div class="scale">{picks}</div>
<h2>What is present?</h2><div class="tags">{tagbtns}</div>
<h2>A note, if you want one</h2>
<textarea class="note-input" rows="4" placeholder="What is your body noticing? Leave this empty if you would rather."></textarea>
<div class="actions"><button class="btn btn--amber">Log this check in</button></div></form>
<hr class="rule">
<section><h2>This week</h2><div class="week">{WEEK}</div></section>
<h2>Your last 30 days</h2>
<div class="stats"><div class="stat"><span class="stat__n">3.4</span><span class="stat__label">Average out of 5</span></div>
<div class="stat"><span class="stat__n">18</span><span class="stat__label">this month</span></div></div>
<section><h2>Words you reached for</h2><ul class="bars">{bars}</ul></section>
<section><h2>Recent notes</h2><ul class="checkins">{checks}</ul></section>
</div></div></main>{tabs('Track')}'''))

# ------------------------------------------------------------------ profile

SCREENS['profile'] = ('Profile', doc('Profile', f'''{bar()}<main>
<div class="page">{canopy("Grace Adeyemi", "grace@example.org")}<div class="shell">

<section class="card"><div class="avatar-row">
<div class="avatar"><span class="avatar__initial">G</span></div>
<div class="avatar-actions"><label class="btn btn--quiet btn--small" for="avatar-file">Edit</label>
<input class="vh" id="avatar-file" type="file" name="avatar" accept="image/jpeg,image/png,image/webp"></div></div></section>

<div class="stats"><div class="stat"><span class="stat__n">26/99</span><span class="stat__label">Lessons completed</span></div>
<div class="stat"><span class="stat__n">1</span><span class="stat__label">Badges</span></div></div>

<section class="card"><h2>Identity</h2>
<form>{field('Preferred name', 'Grace Adeyemi')}<div class="actions"><button class="btn btn--amber">Save changes</button></div></form>
<dl class="detail"><dt>Email address</dt><dd>grace@example.org</dd><dt>Phone number</dt><dd>+234 801 234 5678</dd></dl>
<p class="quiet">Changing your email or phone affects how you sign in.</p></section>

<section class="card"><h2>PIN and unlocking</h2>
<p>A PIN is set. The key to your session is sealed under it and nothing readable is left on this computer.</p>
<p class="quiet">The PIN never leaves the device and is never sent to us.</p>
<div class="actions"><button class="btn btn--quiet">Lock now</button><button class="btn btn--danger">Remove the PIN</button></div></section>

<section class="card"><h2>Language</h2>
<select><option>English</option><option>Naij\u00e1</option><option>Hausa</option><option>Yor\u00f9b\u00e1</option><option>Igbo</option><option>Kiswahili</option><option>Fran\u00e7ais</option><option>\u0627\u0644\u0639\u0631\u0628\u064a\u0629</option></select>
<p class="quiet">The choice stays on this device and is sent with every lesson request.</p></section>

<section class="card"><h2>Badges</h2>
<ul class="badges">
<li>{ico('badge')}<span>Understanding Trauma</span></li>
<li class="is-locked">{ico('shield')}<span>Self Awareness</span></li>
<li>{ico('check')}<span>Regulation and Stabilisation</span></li>
</ul>
<p class="quiet">What you have reached so far</p></section>

<section class="card"><h2>Certificates</h2>
<ul class="plain"><li><span>Understanding Trauma</span><code class="serial">TC-4H8F-ECFE-JEWN</code></li></ul>
<p class="quiet">Anyone can check a serial at traumacompendium.org/verify</p></section>

<section class="card"><h2>Your copy</h2>
<p>Every entry in one file, oldest first. It is yours to keep.</p>
<div class="actions"><button class="btn btn--quiet">Export my journal (JSON)</button><button class="btn btn--quiet">Export my journal (CSV)</button></div>
<hr class="rule">
<h3>Delete account</h3>
<p>There is no holding period. Nothing is moved to a recycle bin.</p>
<button class="btn btn--danger">Delete my account now</button></section>

<section class="card"><button class="btn btn--quiet btn--full">Sign out</button></section>
<p class="quiet centred">TraumaCompendium \u2014 Trauma informed and neurodivergent affirming</p>
</div></div></main>{tabs('Profile')}'''))

# ------------------------------------------------------------------ states

SCREENS['not-found'] = ('Nothing here', doc('Not found', f"""{bar()}<main>
<div class="page">{canopy('That page is not here', 'Either it moved, or the address has a typo in it. Nothing has been deleted.')}
<div class="shell">
<p class="quiet broken"><code>/journal/does-not-exist</code></p>
<div class="actions"><button class="btn btn--amber">{ico('arrow')}<span>Go home</span></button>
<button class="btn btn--quiet">Journal</button></div>
<p class="quiet">Your lessons, your journal and your check-ins are where you left them.</p>
</div></div></main>{tabs()}"""))

SCREENS['states'] = ('Loading, empty, offline', doc('States', f'''{bar()}<main>
<div class="page">{canopy("States", "What the screens do while they wait, and when they cannot.")}<div class="shell">
<div class="loading"><span class="loading__dot"></span><span class="loading__dot"></span><span class="loading__dot"></span><span class="loading__label">Opening your lesson</span></div>
<hr class="rule">
<div class="empty"><h3>Your journal is waiting</h3><p>When you are ready, write a line or a page.</p></div>
<hr class="rule">
<div class="problem"><h3>No connection</h3><p>No connection. Check your network and try again.</p>
<button class="btn btn--quiet">Try again</button></div>
<hr class="rule">
<div class="toast">Logged. Thank you for noticing \u2014 that itself is the work.</div>
</div></div></main>{tabs()}'''))


def build():
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(os.path.join(OUT, 'screens'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'css'), exist_ok=True)

    shutil.copy(os.path.join(HERE, 'css', 'app.css'), os.path.join(OUT, 'css', 'app.css'))

    frames = []

    for slug, (title, html) in SCREENS.items():
        path = os.path.join(OUT, 'screens', slug + '.html')
        io.open(path, 'w', encoding='utf-8', newline='\n').write(html)

        frames.append(f'''<figure class="shot">
<figcaption><strong>{title}</strong><a href="screens/{slug}.html" target="_blank">open on its own</a></figcaption>
<iframe src="screens/{slug}.html" title="{title}" loading="lazy"></iframe>
</figure>''')

    wide = []
    for slug, (title, html) in SCREENS.items():
        if slug in ('learn', 'journal', 'track', 'profile', 'lesson', 'sign-in'):
            wide.append(f'''<figure class="shot shot--wide">
<figcaption><strong>{title}</strong><a href="screens/{slug}.html" target="_blank">open on its own</a></figcaption>
<div class="deskwrap"><iframe src="screens/{slug}.html" title="{title} on a desktop" loading="lazy"></iframe></div>
</figure>''')

    index = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>account.traumacompendium.org \u2014 every screen</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
<style>
:root {{ color-scheme: light dark; --ink:#15171a; --muted:#6b7076; --line:rgba(21,23,26,.12); --bg:#f6f3ec; --card:#fff; }}
@media (prefers-color-scheme: dark) {{ :root {{ --ink:#f3ede7; --muted:#c0ab9c; --line:rgba(255,245,235,.14); --bg:#15100b; --card:#1c1510; }} }}
* {{ box-sizing: border-box; }}
body {{ margin:0; background:var(--bg); color:var(--ink);
  font:400 16px/1.6 'Atkinson Hyperlegible', Georgia, serif; padding:clamp(20px,4vw,48px); }}
h1 {{ font:800 clamp(1.8rem,4vw,2.6rem)/1.1 'Plus Jakarta Sans',system-ui,sans-serif; letter-spacing:-.03em; margin:0 0 10px; }}
.intro {{ max-width:70ch; color:var(--muted); margin-bottom:40px; }}
.intro code {{ font-size:14px; }}
.grid {{ display:grid; gap:clamp(20px,3vw,36px); grid-template-columns:repeat(auto-fill,minmax(390px,1fr)); }}
.shot {{ margin:0; background:var(--card); border:1px solid var(--line); }}
figcaption {{ display:flex; justify-content:space-between; align-items:baseline; gap:12px;
  padding:12px 14px; border-bottom:1px solid var(--line);
  font:600 14px/1.3 'Plus Jakarta Sans',system-ui,sans-serif; }}
figcaption a {{ font-size:12.5px; color:var(--muted); }}
iframe {{ display:block; width:100%; height:760px; border:0; background:#fff8e1; }}
h2 {{ font:700 clamp(1.2rem,2.4vw,1.6rem)/1.2 'Plus Jakarta Sans',system-ui,sans-serif;
  letter-spacing:-.02em; margin:48px 0 6px; }}
.note {{ color:var(--muted); max-width:66ch; margin:0 0 24px; font-size:15px; }}
.grid--wide {{ grid-template-columns:1fr; }}
@media (min-width:1500px) {{ .grid--wide {{ grid-template-columns:repeat(2,1fr); }} }}
.deskwrap {{ width:704px; max-width:100%; height:506px; overflow:hidden; }}
.deskwrap iframe {{ width:1280px; height:920px; transform:scale(.55); transform-origin:0 0; }}
.shot--wide iframe {{ background:#fff8e1; }}
@media (prefers-color-scheme: dark) {{ iframe {{ background:#1f160f; }} }}
</style></head><body>

<h1>account.traumacompendium.org</h1>
<div class="intro">
<p>Every screen, rendered with the real stylesheet. These are static: nothing
is wired up, and the content is representative rather than real.</p>
<p><strong>Switch your system to dark mode and reload</strong> to see the Ember
palette. The app follows the machine, and declares <code>color-scheme</code> so
the browser does not repaint it.</p>
<p>Each frame is 390px wide, a small phone. Drag the window narrower or wider
to watch them reflow; the bar swaps its links for the bottom tabs at 720px.</p>
</div>

<h2>On a phone, 390px</h2>
<div class="grid">
{''.join(frames)}
</div>

<h2>On a desktop, 1280px</h2>
<p class="note">The bar becomes a rail down the left, the reading column widens,
and the lists that were stacked for want of room go two and three across.
Shown scaled to fit; open one on its own to see it at full size.</p>
<div class="grid grid--wide">
{''.join(wide)}
</div>

</body></html>'''

    io.open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8', newline='\n').write(index)

    print('%d screens' % len(SCREENS))
    for slug in SCREENS:
        print('  ' + slug)
    print('\nopen %s' % os.path.join(OUT, 'index.html'))


build()
