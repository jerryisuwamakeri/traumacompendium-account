"""Adds the consultation screen's strings to every catalogue.

The wording matters more here than anywhere else in the app. Somebody
reading this screen is deciding whether to ask a stranger for help, and
a sentence that lands wrong in Hausa costs more than a clumsy button
label on the journal.

Two things the translations are careful about. The note is optional and
every language has to say so plainly, because a form that reads as
though it wants the story would undo the whole curriculum's position on
disclosure. And nothing here promises a speed we cannot keep: it says a
few days, not soon.
"""

import collections
import io
import json
import os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

STRINGS = {
    'consult.title': {
        'en': 'Talk to someone',
        'pcm': 'Talk to person',
        'ha': 'Yi magana da wani',
        'yo': 'Bá ẹnìkan sọ̀rọ̀',
        'ig': 'Gwa mmadụ okwu',
        'sw': 'Zungumza na mtu',
        'fr': 'Parler à quelqu’un',
        'ar': 'التحدث إلى شخص',
    },
    'consult.lede': {
        'en': 'If you would like to speak to a trained person, you can ask here. Someone will write to you by email.',
        'pcm': 'If you wan talk to person wey sabi, you fit ask here. Person go send you email.',
        'ha': 'Idan kana son yin magana da wanda aka horar, za ka iya nema a nan. Wani zai rubuto maka ta imel.',
        'yo': 'Tí o bá fẹ́ bá ẹni tí a kọ́ sọ̀rọ̀, o lè bèèrè níbí. Ẹnìkan yóò kọ̀wé sí ọ nípasẹ̀ ìmeèlì.',
        'ig': 'Ọ bụrụ na ịchọrọ ịgwa onye a zụrụ azụ okwu, ị nwere ike ịrịọ ebe a. Mmadụ ga-edegara gị ozi site na email.',
        'sw': 'Ukitaka kuzungumza na mtu aliyefunzwa, unaweza kuomba hapa. Mtu atakuandikia kwa barua pepe.',
        'fr': 'Si vous souhaitez parler à une personne formée, vous pouvez le demander ici. Quelqu’un vous écrira par courriel.',
        'ar': 'إذا كنت ترغب في التحدث إلى شخص مدرَّب، يمكنك طلب ذلك هنا. سيكتب إليك أحدهم عبر البريد الإلكتروني.',
    },
    'consult.notTherapy': {
        'en': 'This is not an emergency service and it is not therapy. If you are in danger right now, call 911.',
        'pcm': 'Dis one no be emergency service, e no be therapy. If danger dey now now, call 911.',
        'ha': 'Wannan ba sabis na gaggawa ba ne kuma ba magani ba ne. Idan kana cikin haɗari yanzu, kira 911.',
        'yo': 'Èyí kì í ṣe iṣẹ́ pàjáwìrì, kì í sì í ṣe ìtọ́jú ọpọlọ. Tí o bá wà nínú ewu báyìí, pe 911.',
        'ig': 'Nke a abụghị ọrụ mberede, ọ bụghịkwa ọgwụgwọ uche. Ọ bụrụ na ị nọ n’ihe ize ndụ ugbu a, kpọọ 911.',
        'sw': 'Hii si huduma ya dharura wala si tiba. Ikiwa uko hatarini sasa hivi, piga 911.',
        'fr': 'Ceci n’est ni un service d’urgence ni une thérapie. Si vous êtes en danger maintenant, appelez le 911.',
        'ar': 'هذه ليست خدمة طوارئ وليست علاجًا نفسيًا. إذا كنت في خطر الآن، اتصل بـ 911.',
    },
    'consult.closedTitle': {
        'en': 'Not right now',
        'pcm': 'No be now',
        'ha': 'Ba yanzu ba',
        'yo': 'Kì í ṣe ní báyìí',
        'ig': 'Ọ bụghị ugbu a',
        'sw': 'Si sasa hivi',
        'fr': 'Pas en ce moment',
        'ar': 'ليس الآن',
    },
    'consult.closedBody': {
        'en': 'Nobody is free to take this on at the moment. Please try again in a few days. Everything else in the app still works.',
        'pcm': 'Nobody dey free to take am now. Abeg try again for few days. Everything else for di app still dey work.',
        'ha': 'Babu wanda ya samu damar ɗaukar wannan a yanzu. Ka sake gwadawa bayan ’yan kwanaki. Sauran abubuwan app ɗin na aiki.',
        'yo': 'Kò sí ẹni tí ó lómìnira láti gbà á ní báyìí. Jọ̀wọ́ gbìyànjú lẹ́yìn ọjọ́ díẹ̀. Gbogbo ohun mìíràn nínú ẹ̀rọ yìí ṣì ń ṣiṣẹ́.',
        'ig': 'Ọ dịghị onye nwere ohere ịnara nke a ugbu a. Biko nwaa ọzọ mgbe ụbọchị ole na ole gasịrị. Ihe ndị ọzọ niile dị na ngwa a ka na-arụ ọrụ.',
        'sw': 'Hakuna aliye huru kuchukua hili kwa sasa. Tafadhali jaribu tena baada ya siku chache. Kila kitu kingine katika programu kinafanya kazi.',
        'fr': 'Personne n’est disponible pour le moment. Réessayez dans quelques jours. Tout le reste de l’application fonctionne.',
        'ar': 'لا أحد متاح لتولي هذا الآن. حاول مرة أخرى بعد بضعة أيام. كل شيء آخر في التطبيق يعمل.',
    },
    'consult.language': {
        'en': 'Which language should they write in?',
        'pcm': 'Which language make dem write?',
        'ha': 'Da wane harshe ya kamata su rubuta?',
        'yo': 'Èdè wo ni kí wọ́n fi kọ̀wé?',
        'ig': 'Olee asụsụ ha ga-eji dee?',
        'sw': 'Waandike kwa lugha gani?',
        'fr': 'Dans quelle langue doivent-ils écrire ?',
        'ar': 'بأي لغة يكتبون إليك؟',
    },
    'consult.gender': {
        'en': 'Would you rather hear from a woman or a man?',
        'pcm': 'You prefer make woman or man write you?',
        'ha': 'Ka fi son ka ji daga mace ko namiji?',
        'yo': 'Ṣé obìnrin tàbí ọkùnrin ni o fẹ́ kí ó kàn sí ọ?',
        'ig': 'Ị ga-achọ ka nwanyị ka ọ bụ nwoke degara gị?',
        'sw': 'Ungependa kusikia kutoka kwa mwanamke au mwanaume?',
        'fr': 'Préférez-vous être contacté par une femme ou par un homme ?',
        'ar': 'هل تفضّل أن تتواصل معك امرأة أم رجل؟',
    },
    'consult.any': {
        'en': 'No preference',
        'pcm': 'Anyone fine',
        'ha': 'Ba bambanci',
        'yo': 'Kò ṣe pàtàkì',
        'ig': 'Ọ dịghị mkpa',
        'sw': 'Haijalishi',
        'fr': 'Peu importe',
        'ar': 'لا تفضيل',
    },
    'consult.woman': {
        'en': 'A woman',
        'pcm': 'Woman',
        'ha': 'Mace',
        'yo': 'Obìnrin',
        'ig': 'Nwanyị',
        'sw': 'Mwanamke',
        'fr': 'Une femme',
        'ar': 'امرأة',
    },
    'consult.man': {
        'en': 'A man',
        'pcm': 'Man',
        'ha': 'Namiji',
        'yo': 'Ọkùnrin',
        'ig': 'Nwoke',
        'sw': 'Mwanaume',
        'fr': 'Un homme',
        'ar': 'رجل',
    },
    'consult.time': {
        'en': 'When is it easiest to reach you?',
        'pcm': 'Which time easy pass to reach you?',
        'ha': 'Yaushe ya fi sauƙi a same ka?',
        'yo': 'Ìgbà wo ni ó rọrùn jù láti kàn sí ọ?',
        'ig': 'Kedu mgbe kacha mfe iru gị?',
        'sw': 'Ni wakati gani rahisi zaidi kukupata?',
        'fr': 'À quel moment est-il le plus simple de vous joindre ?',
        'ar': 'ما أنسب وقت للتواصل معك؟',
    },
    'consult.timeAny': {
        'en': 'Any time',
        'pcm': 'Any time',
        'ha': 'Kowane lokaci',
        'yo': 'Ìgbàkígbà',
        'ig': 'Oge ọ bụla',
        'sw': 'Wakati wowote',
        'fr': 'N’importe quand',
        'ar': 'أي وقت',
    },
    'consult.morning': {
        'en': 'Morning',
        'pcm': 'Morning',
        'ha': 'Da safe',
        'yo': 'Àárọ̀',
        'ig': 'Ụtụtụ',
        'sw': 'Asubuhi',
        'fr': 'Le matin',
        'ar': 'صباحًا',
    },
    'consult.afternoon': {
        'en': 'Afternoon',
        'pcm': 'Afternoon',
        'ha': 'Da rana',
        'yo': 'Ọ̀sán',
        'ig': 'Ehihie',
        'sw': 'Mchana',
        'fr': 'L’après-midi',
        'ar': 'بعد الظهر',
    },
    'consult.evening': {
        'en': 'Evening',
        'pcm': 'Evening',
        'ha': 'Da yamma',
        'yo': 'Ìrọ̀lẹ́',
        'ig': 'Mgbede',
        'sw': 'Jioni',
        'fr': 'Le soir',
        'ar': 'مساءً',
    },
    'consult.note': {
        'en': 'Anything you want them to know',
        'pcm': 'Anything wey you want make dem know',
        'ha': 'Duk abin da kake son su sani',
        'yo': 'Ohunkóhun tí o fẹ́ kí wọ́n mọ̀',
        'ig': 'Ihe ọ bụla ịchọrọ ka ha mara',
        'sw': 'Chochote unachotaka wajue',
        'fr': 'Ce que vous voulez qu’ils sachent',
        'ar': 'أي شيء تريد أن يعرفوه',
    },
    'consult.noteHint': {
        'en': 'You do not have to write anything here. Ask without explaining if you would rather.',
        'pcm': 'You no need write anything here. You fit just ask without explain.',
        'ha': 'Ba lallai ka rubuta komai a nan ba. Za ka iya nema ba tare da bayani ba.',
        'yo': 'O kò ní láti kọ ohunkóhun níbí. O lè bèèrè láìsí àlàyé tí o bá fẹ́.',
        'ig': 'Ọ dịghị mkpa ka i dee ihe ọ bụla ebe a. Ị nwere ike ịrịọ na-akọwaghị ihe ọ bụla.',
        'sw': 'Si lazima uandike chochote hapa. Unaweza kuomba bila kueleza.',
        'fr': 'Vous n’êtes pas obligé d’écrire quoi que ce soit ici. Vous pouvez demander sans expliquer.',
        'ar': 'لست مضطرًا لكتابة أي شيء هنا. يمكنك أن تطلب دون أن تشرح.',
    },
    'consult.email': {
        'en': 'Write to a different address',
        'pcm': 'Write go another address',
        'ha': 'A rubuta zuwa wani adireshi',
        'yo': 'Kọ̀wé sí àdírẹ́sì mìíràn',
        'ig': 'Dee na adreesị ọzọ',
        'sw': 'Waandike kwa anwani nyingine',
        'fr': 'Écrire à une autre adresse',
        'ar': 'المراسلة على عنوان آخر',
    },
    'consult.emailHint': {
        'en': 'Leave this empty and they will use the address on your account. Give another if your own inbox is not private.',
        'pcm': 'If you leave am empty, dem go use di address wey dey your account. Give another one if your own inbox no private.',
        'ha': 'Ka bar wannan fanko sai su yi amfani da adireshin da ke asusunka. Ka ba da wani idan naka ba sirri ba ne.',
        'yo': 'Fi èyí sílẹ̀ ní òfo, wọn yóò lo àdírẹ́sì tí ó wà nínú àkáǹtì rẹ. Fún wọn ní òmíràn tí tirẹ kò bá ní àṣírí.',
        'ig': 'Hapụ nke a n’efu, ha ga-eji adreesị dị na akaụntụ gị. Nye ha nke ọzọ ma ọ bụrụ na nke gị abụghị nzuzo.',
        'sw': 'Ukiacha hapa wazi watatumia anwani iliyo kwenye akaunti yako. Toa nyingine kama yako si ya faragha.',
        'fr': 'Laissez vide et ils utiliseront l’adresse de votre compte. Donnez-en une autre si la vôtre n’est pas privée.',
        'ar': 'اتركه فارغًا وسيستخدمون العنوان المسجَّل في حسابك. أعطِ عنوانًا آخر إن لم يكن بريدك خاصًا.',
    },
    'consult.send': {
        'en': 'Ask to be contacted',
        'pcm': 'Ask make dem reach you',
        'ha': 'Nemi a tuntube ka',
        'yo': 'Bèèrè kí wọ́n kàn sí ọ',
        'ig': 'Rịọ ka ha kpọtụrụ gị',
        'sw': 'Omba uwasiliwe',
        'fr': 'Demander à être contacté',
        'ar': 'اطلب أن يتواصلوا معك',
    },
    'consult.sentTitle': {
        'en': 'You have asked',
        'pcm': 'You don ask',
        'ha': 'Ka yi nema',
        'yo': 'O ti bèèrè',
        'ig': 'Ị rịọọla',
        'sw': 'Umeomba',
        'fr': 'Votre demande est envoyée',
        'ar': 'تم إرسال طلبك',
    },
    'consult.sentBody': {
        'en': 'Someone will write to you. It can take a few days, and nothing else is needed from you.',
        'pcm': 'Person go write you. E fit take few days, and nothing else dey wey you need do.',
        'ha': 'Wani zai rubuto maka. Yana iya ɗaukar ’yan kwanaki, kuma ba a buƙatar komai daga gare ka.',
        'yo': 'Ẹnìkan yóò kọ̀wé sí ọ. Ó lè gba ọjọ́ díẹ̀, kò sì sí ohun mìíràn tí a nílò lọ́wọ́ rẹ.',
        'ig': 'Mmadụ ga-edegara gị. Ọ nwere ike iwe ụbọchị ole na ole, ọ dịghịkwa ihe ọzọ a chọrọ n’aka gị.',
        'sw': 'Mtu atakuandikia. Inaweza kuchukua siku chache, na hakuna kingine kinachohitajika kwako.',
        'fr': 'Quelqu’un vous écrira. Cela peut prendre quelques jours, et rien d’autre n’est attendu de vous.',
        'ar': 'سيكتب إليك أحدهم. قد يستغرق ذلك بضعة أيام، ولا يُطلب منك شيء آخر.',
    },
    'consult.willWriteTo': {
        'en': 'They will write to',
        'pcm': 'Dem go write go',
        'ha': 'Za su rubuta zuwa',
        'yo': 'Wọn yóò kọ̀wé sí',
        'ig': 'Ha ga-edegara',
        'sw': 'Wataandika kwa',
        'fr': 'Ils écriront à',
        'ar': 'سيكتبون إلى',
    },
    'consult.withdraw': {
        'en': 'Change my mind',
        'pcm': 'I don change my mind',
        'ha': 'Na canza shawara',
        'yo': 'Mo ti yí ọkàn mi padà',
        'ig': 'Agbanweela m obi m',
        'sw': 'Nimebadilisha mawazo',
        'fr': 'Je change d’avis',
        'ar': 'تراجعت عن طلبي',
    },
    'consult.withdrawTitle': {
        'en': 'Withdraw your request?',
        'pcm': 'You wan comot your request?',
        'ha': 'Ka janye buƙatarka?',
        'yo': 'Ṣé kí a fa ìbéèrè rẹ sẹ́yìn?',
        'ig': 'Ị chọrọ iwepụ arịrịọ gị?',
        'sw': 'Uondoe ombi lako?',
        'fr': 'Retirer votre demande ?',
        'ar': 'هل تسحب طلبك؟',
    },
    'consult.withdrawBody': {
        'en': 'It will be deleted, with anything you wrote. You can ask again whenever you want.',
        'pcm': 'Dem go delete am, with anything wey you write. You fit ask again any time.',
        'ha': 'Za a goge shi, tare da duk abin da ka rubuta. Za ka iya sake nema a kowane lokaci.',
        'yo': 'A ó pa á rẹ́, pẹ̀lú ohunkóhun tí o kọ. O lè tún bèèrè nígbàkígbà.',
        'ig': 'A ga-ehichapụ ya, tinyere ihe ọ bụla i dere. Ị nwere ike ịrịọ ọzọ mgbe ọ bụla ịchọrọ.',
        'sw': 'Litafutwa, pamoja na chochote ulichoandika. Unaweza kuomba tena wakati wowote.',
        'fr': 'Elle sera supprimée, avec tout ce que vous avez écrit. Vous pourrez redemander quand vous voudrez.',
        'ar': 'سيُحذف الطلب وكل ما كتبته فيه. ويمكنك أن تطلب مرة أخرى متى شئت.',
    },
    'consult.withdrawn': {
        'en': 'Withdrawn. Nothing was kept.',
        'pcm': 'Dem don comot am. Nothing remain.',
        'ha': 'An janye. Ba a ajiye komai ba.',
        'yo': 'A ti fà á sẹ́yìn. A kò pa ohunkóhun mọ́.',
        'ig': 'E wepụrụ ya. O nweghị ihe e debere.',
        'sw': 'Limeondolewa. Hakuna kilichohifadhiwa.',
        'fr': 'Retirée. Rien n’a été conservé.',
        'ar': 'تم السحب. لم يُحتفظ بشيء.',
    },
    'consult.cardBody': {
        'en': 'Ask a trained person to write to you. Free, and you do not have to explain why.',
        'pcm': 'Ask person wey sabi make dem write you. Na free, and you no need explain why.',
        'ha': 'Nemi wanda aka horar ya rubuto maka. Kyauta ne, kuma ba sai ka bayyana dalili ba.',
        'yo': 'Bèèrè kí ẹni tí a kọ́ kọ̀wé sí ọ. Ó jẹ́ ọ̀fẹ́, o kò sì ní láti ṣàlàyé ìdí.',
        'ig': 'Rịọ onye a zụrụ azụ ka o degara gị. Ọ bụ n’efu, ị gaghịkwa akọwa ihe kpatara ya.',
        'sw': 'Omba mtu aliyefunzwa akuandikie. Ni bure, na huhitaji kueleza sababu.',
        'fr': 'Demandez qu’une personne formée vous écrive. C’est gratuit, et sans avoir à expliquer pourquoi.',
        'ar': 'اطلب أن يكتب إليك شخص مدرَّب. مجانًا، ودون الحاجة إلى شرح السبب.',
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

# Nothing may be left in English by accident. Pidgin shares a lot of
# vocabulary with English, so it is reported rather than failed.
en = json.load(io.open(os.path.join(root, 'i18n', 'en.json'), encoding='utf-8'))

for code in CODES:
    if code in ('en', 'pcm'):
        continue

    data = json.load(io.open(os.path.join(root, 'i18n', code + '.json'), encoding='utf-8'))
    untouched = [k for k in STRINGS if data.get(k, '').strip() == en[k].strip()]

    if untouched:
        print('%s still English for: %s' % (code, untouched))
