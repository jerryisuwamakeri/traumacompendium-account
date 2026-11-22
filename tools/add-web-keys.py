"""Adds the browser client's own strings to every catalogue.

Only strings the app had no equivalent for. Everything else was repointed
at a key the phone already uses, so a sentence reads the same in both.
"""

import collections
import io
import json
import os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

STRINGS = {
    'web.loading': {
        'en': 'Loading', 'pcm': 'E dey load', 'ha': 'Ana ɗaukowa',
        'yo': 'Ń gbé e wá', 'ig': 'Na-ebubata', 'sw': 'Inapakia',
        'fr': 'Chargement', 'ar': 'جارٍ التحميل',
    },
    'web.working': {
        'en': 'Working', 'pcm': 'E dey work', 'ha': 'Ana aiki',
        'yo': 'Ń ṣiṣẹ́', 'ig': 'Na-arụ ọrụ', 'sw': 'Inafanya kazi',
        'fr': 'En cours', 'ar': 'جارٍ العمل',
    },
    'web.signingIn': {
        'en': 'Signing in', 'pcm': 'We dey sign you in', 'ha': 'Ana shiga',
        'yo': 'Ń wọlé', 'ig': 'Na-abanye', 'sw': 'Inaingia',
        'fr': 'Connexion', 'ar': 'جارٍ تسجيل الدخول',
    },
    'web.save': {
        'en': 'Save', 'pcm': 'Save am', 'ha': 'Ajiye',
        'yo': 'Fi pamọ́', 'ig': 'Chekwaa', 'sw': 'Hifadhi',
        'fr': 'Enregistrer', 'ar': 'حفظ',
    },
    'web.saved': {
        'en': 'Saved', 'pcm': 'E don save', 'ha': 'An ajiye',
        'yo': 'A ti fi pamọ́', 'ig': 'Echekwala', 'sw': 'Imehifadhiwa',
        'fr': 'Enregistré', 'ar': 'تم الحفظ',
    },
    'web.cancel': {
        'en': 'Cancel', 'pcm': 'Leave am', 'ha': 'Soke',
        'yo': 'Fagilé', 'ig': 'Kagbuo', 'sw': 'Ghairi',
        'fr': 'Annuler', 'ar': 'إلغاء',
    },
    'web.back': {
        'en': 'Back', 'pcm': 'Go back', 'ha': 'Koma baya',
        'yo': 'Padà', 'ig': 'Laghachi', 'sw': 'Rudi',
        'fr': 'Retour', 'ar': 'رجوع',
    },
    'web.loadMore': {
        'en': 'Load more', 'pcm': 'Show me more', 'ha': 'Ƙara nuna',
        'yo': 'Fi jù kún', 'ig': 'Gosi ndị ọzọ', 'sw': 'Pakua zaidi',
        'fr': 'Afficher plus', 'ar': 'عرض المزيد',
    },
    'web.email': {
        'en': 'Email address', 'pcm': 'Email address', 'ha': 'Adireshin imel',
        'yo': 'Àdírẹ́sì ímeèlì', 'ig': 'Adreesị ozi-e', 'sw': 'Anwani ya barua pepe',
        'fr': 'Adresse e-mail', 'ar': 'عنوان البريد الإلكتروني',
    },
    'web.phone': {
        'en': 'Phone number', 'pcm': 'Phone number', 'ha': 'Lambar waya',
        'yo': 'Nọ́mbà fóònù', 'ig': 'Nọmba ekwentị', 'sw': 'Namba ya simu',
        'fr': 'Numéro de téléphone', 'ar': 'رقم الهاتف',
    },
    'web.phoneHint': {
        'en': 'With your country code, like +234.',
        'pcm': 'Put your country code, like +234.',
        'ha': 'Da lambar ƙasarka, kamar +234.',
        'yo': 'Pẹ̀lú kóòdù orílẹ̀-èdè rẹ, bí +234.',
        'ig': 'Tinye koodu obodo gị, dị ka +234.',
        'sw': 'Pamoja na msimbo wa nchi yako, kama +234.',
        'fr': 'Avec votre indicatif pays, par exemple +234.',
        'ar': 'مع رمز بلدك، مثل +234.',
    },
    'web.code': {
        'en': '6-digit code', 'pcm': 'The 6 numbers', 'ha': 'Lamba mai lamba 6',
        'yo': 'Kóòdù oní nọ́mbà mẹ́fà', 'ig': 'Koodu ọnụọgụ isii',
        'sw': 'Msimbo wa tarakimu 6', 'fr': 'Code à 6 chiffres',
        'ar': 'رمز من ٦ أرقام',
    },
    'web.signedOut': {
        'en': 'You have been signed out.',
        'pcm': 'Dem don sign you out.',
        'ha': 'An fitar da kai.',
        'yo': 'A ti mú ọ jáde.',
        'ig': 'A kwụsịla nnọkọ gị.',
        'sw': 'Umetolewa nje.',
        'fr': 'Vous avez été déconnecté.',
        'ar': 'تم تسجيل خروجك.',
    },
    'web.pictureTooBig': {
        'en': 'That picture is too large. 6 MB at most.',
        'pcm': 'Dis picture too big. Na 6 MB be di max.',
        'ha': 'Hoton ya yi girma sosai. Mafi yawa 6 MB.',
        'yo': 'Àwòrán náà tóbi jù. 6 MB ni ó pọ̀ jù.',
        'ig': 'Foto ahụ buru ibu. 6 MB kacha.',
        'sw': 'Picha hiyo ni kubwa mno. Kiwango cha juu ni 6 MB.',
        'fr': 'Cette image est trop lourde. 6 Mo au maximum.',
        'ar': 'هذه الصورة كبيرة جدًا. ٦ ميغابايت كحد أقصى.',
    },
    'web.serialCheck': {
        'en': 'Anyone can check a serial at traumacompendium.org/verify',
        'pcm': 'Anybody fit check di serial for traumacompendium.org/verify',
        'ha': 'Kowa na iya duba lambar a traumacompendium.org/verify',
        'yo': 'Ẹnikẹ́ni lè ṣàyẹ̀wò nọ́mbà náà ní traumacompendium.org/verify',
        'ig': 'Onye ọ bụla nwere ike ịlele nọmba ahụ na traumacompendium.org/verify',
        'sw': 'Mtu yeyote anaweza kuthibitisha namba kwenye traumacompendium.org/verify',
        'fr': 'Chacun peut vérifier un numéro sur traumacompendium.org/verify',
        'ar': 'يمكن لأي شخص التحقق من الرقم على traumacompendium.org/verify',
    },
    'web.accountDeleted': {
        'en': 'Your account is deleted.',
        'pcm': 'Your account don comot.',
        'ha': 'An goge asusunka.',
        'yo': 'A ti pa àkọọ́nù rẹ rẹ́.',
        'ig': 'E hichapụla akaụntụ gị.',
        'sw': 'Akaunti yako imefutwa.',
        'fr': 'Votre compte est supprimé.',
        'ar': 'تم حذف حسابك.',
    },
}

CODES = ['en', 'pcm', 'ha', 'yo', 'ig', 'sw', 'fr', 'ar']

for code in CODES:
    path = os.path.join(root, 'i18n', code + '.json')
    data = json.load(io.open(path, encoding='utf-8'), object_pairs_hook=collections.OrderedDict)

    added = 0
    for key, byLang in STRINGS.items():
        value = byLang.get(code) or byLang['en']
        if key not in data:
            added += 1
        data[key] = value

    io.open(path, 'w', encoding='utf-8', newline='\n').write(
        json.dumps(data, ensure_ascii=False, indent=2) + '\n')

    print('%-4s %4d keys (+%d)' % (code, len(data), added))

# No catalogue may be short of English, or that language silently falls back.
en = json.load(io.open(os.path.join(root, 'i18n', 'en.json'), encoding='utf-8'))
for code in CODES:
    data = json.load(io.open(os.path.join(root, 'i18n', code + '.json'), encoding='utf-8'))
    gaps = [k for k in en if k not in data]
    if gaps:
        print('%s is missing %d: %s' % (code, len(gaps), gaps[:5]))
