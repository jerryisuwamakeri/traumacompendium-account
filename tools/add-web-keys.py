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
    'web.pinOnBody': {
        'en': 'A PIN is set. The key to your session is sealed under it and nothing readable is left on this computer.',
        'pcm': 'PIN dey set. Dem lock your session key under am, so nothing wey person fit read remain for dis computer.',
        'ha': 'An saita PIN. An rufe maɓallin zamanka a ƙarƙashinsa, kuma babu abin da za a iya karantawa da ya rage a wannan kwamfuta.',
        'yo': 'A ti ṣètò PIN. A ti fi kọ́kọ́rọ́ ìgbà rẹ pamọ́ lábẹ́ rẹ̀, kò sì sí ohun tí ẹnikẹ́ni lè kà tí ó kù lórí kọ̀ǹpútà yìí.',
        'ig': 'Edobela PIN. Ekpuchiela igodo nnọkọ gị nʼokpuru ya, ọ dịghịkwa ihe a pụrụ ịgụ fọdụrụ na kọmpụta a.',
        'sw': 'PIN imewekwa. Ufunguo wa kipindi chako umefungwa chini yake, na hakuna kinachoweza kusomwa kilichobaki kwenye kompyuta hii.',
        'fr': 'Un code est défini. La clé de votre session est scellée dessous et rien de lisible ne reste sur cet ordinateur.',
        'ar': 'تم تعيين رمز. مفتاح جلستك مُشفَّر به، ولم يبق على هذا الحاسوب شيء يمكن قراءته.',
    },
    'web.pinOffBody': {
        'en': 'Set a PIN and this computer can keep you signed in safely. What is stored is locked under the PIN, so it is no use to anybody who does not know it.',
        'pcm': 'Set PIN and dis computer fit keep you sign in safe. Wetin dem store dey lock under di PIN, so e no go help anybody wey no sabi am.',
        'ha': 'Saita PIN sannan wannan kwamfuta za ta iya ci gaba da shigar da kai cikin aminci. Abin da aka ajiye yana ƙarƙashin PIN, don haka ba shi da amfani ga wanda bai san shi ba.',
        'yo': 'Ṣètò PIN kí kọ̀ǹpútà yìí lè jẹ́ kí o wà nínú ìwọlé láìséwu. Ohun tí a fi pamọ́ wà lábẹ́ PIN náà, kò sì wúlò fún ẹni tí kò mọ̀ ọ́n.',
        'ig': 'Debe PIN ka kọmpụta a wee nwee ike idobe gị nʼime nʼenweghị ihe ize ndụ. Ihe echekwara ka PIN ahụ kpuchiri, ya mere ọ baghị uru nye onye na-amaghị ya.',
        'sw': 'Weka PIN na kompyuta hii inaweza kukuweka umeingia kwa usalama. Kilichohifadhiwa kimefungwa chini ya PIN, hivyo hakina maana kwa asiyeijua.',
        'fr': 'Définissez un code et cet ordinateur peut vous garder connecté en sécurité. Ce qui est stocké est scellé sous le code, donc inutile à qui ne le connaît pas.',
        'ar': 'عيّن رمزًا ليبقيك هذا الحاسوب مسجّلًا بأمان. ما يُخزَّن مُقفل بالرمز، فلا ينفع من لا يعرفه.',
    },
    'web.removePinBody': {
        'en': 'The lock comes off and this computer keeps you signed in without asking for anything.',
        'pcm': 'Di lock go comot, and dis computer go keep you sign in without asking you anything.',
        'ha': 'Za a cire kullin kuma wannan kwamfuta za ta ci gaba da shigar da kai ba tare da tambayar komai ba.',
        'yo': 'Ìtìpa náà yóò kúrò, kọ̀ǹpútà yìí yóò sì jẹ́ kí o wà nínú ìwọlé láìbéèrè ohunkóhun.',
        'ig': 'A ga-ewepụ mkpọchi ahụ, kọmpụta a ga-edobekwa gị nʼime nʼajụghị gị ihe ọ bụla.',
        'sw': 'Kufuli litaondolewa na kompyuta hii itakuweka umeingia bila kuuliza chochote.',
        'fr': 'Le verrou est retiré et cet ordinateur vous garde connecté sans rien demander.',
        'ar': 'سيُزال القفل وسيبقيك هذا الحاسوب مسجّلًا دون أن يسأل عن شيء.',
    },
    'web.pinSet': {
        'en': 'PIN set. This computer will ask for it when you come back.',
        'pcm': 'PIN don set. Dis computer go ask for am when you come back.',
        'ha': 'An saita PIN. Wannan kwamfuta za ta tambaye shi lokacin da ka dawo.',
        'yo': 'A ti ṣètò PIN. Kọ̀ǹpútà yìí yóò béèrè rẹ̀ nígbà tí o bá padà.',
        'ig': 'Edobela PIN. Kọmpụta a ga-ajụ gị ya mgbe ị lọghachiri.',
        'sw': 'PIN imewekwa. Kompyuta hii itaiuliza utakaporudi.',
        'fr': 'Code défini. Cet ordinateur le demandera à votre retour.',
        'ar': 'تم تعيين الرمز. سيطلبه هذا الحاسوب عند عودتك.',
    },
    'web.pinSlows': {
        'en': 'the pad waits longer after each wrong try.',
        'pcm': 'di pad go wait longer after every wrong try.',
        'ha': 'allon zai jira tsawon lokaci bayan kowane kuskure.',
        'yo': 'pátákó náà yóò dúró pẹ́ sí i lẹ́yìn àṣìṣe kọ̀ọ̀kan.',
        'ig': 'ngwa ahụ na-echere ogologo oge mgbe ọ bụla ị mehiere.',
        'sw': 'kibodi itasubiri muda mrefu zaidi baada ya kila jaribio lisilo sahihi.',
        'fr': 'le pavé attend plus longtemps après chaque erreur.',
        'ar': 'تنتظر اللوحة مدة أطول بعد كل محاولة خاطئة.',
    },
    'web.lockNeedsHttps': {
        'en': 'A PIN needs a secure connection. Open this page over https.',
        'pcm': 'PIN need secure connection. Open dis page with https.',
        'ha': 'PIN yana buƙatar haɗin tsaro. Buɗe wannan shafin ta https.',
        'yo': 'PIN nílò ìsopọ̀ tí ó ní ààbò. Ṣí ojú-ìwé yìí nípasẹ̀ https.',
        'ig': 'PIN chọrọ njikọ nchekwa. Mepee ibe a site na https.',
        'sw': 'PIN inahitaji muunganisho salama. Fungua ukurasa huu kwa https.',
        'fr': 'Un code exige une connexion sécurisée. Ouvrez cette page en https.',
        'ar': 'يتطلب الرمز اتصالًا آمنًا. افتح هذه الصفحة عبر https.',
    },
    'web.notFoundTitle': {
        'en': 'That page is not here',
        'pcm': 'Dis page no dey here',
        'ha': 'Wannan shafin ba ya nan',
        'yo': 'Ojú-ìwé yẹn kò sí níbí',
        'ig': 'Ibe ahụ adịghị ebe a',
        'sw': 'Ukurasa huo haupo hapa',
        'fr': 'Cette page n’est pas ici',
        'ar': 'هذه الصفحة غير موجودة هنا',
    },
    'web.notFoundBody': {
        'en': 'Either it moved, or the address has a typo in it. Nothing has been deleted.',
        'pcm': 'E fit be say e don shift, or di address get small mistake. Nothing don delete.',
        'ha': 'Ko dai an matsar da shi, ko adireshin yana da kuskure. Ba a goge komai ba.',
        'yo': 'Bóyá ó ti ṣí kúrò, tàbí àṣìṣe wà nínú àdírẹ́sì náà. A kò pa ohunkóhun rẹ́.',
        'ig': 'Ma ọ bụ na ọ kwagara, ma ọ bụ na adreesị ahụ nwere ndehie. O nweghị ihe e hichapụrụ.',
        'sw': 'Labda umehamishwa, au anwani ina hitilafu. Hakuna kilichofutwa.',
        'fr': 'Soit elle a été déplacée, soit l’adresse contient une faute. Rien n’a été supprimé.',
        'ar': 'إمّا أنها نُقلت أو أن العنوان به خطأ مطبعي. لم يُحذف شيء.',
    },
    'web.notFoundHint': {
        'en': 'Your lessons, your journal and your check-ins are where you left them.',
        'pcm': 'Your lessons, your journal and your check-ins still dey where you leave dem.',
        'ha': 'Darussanka, littafin tarihinka da bayananka suna inda ka bar su.',
        'yo': 'Àwọn ẹ̀kọ́ rẹ, ìwé àkọsílẹ̀ rẹ àti àwọn àyẹ̀wò rẹ wà níbi tí o fi wọ́n sí.',
        'ig': 'Ihe ọmụmụ gị, akwụkwọ ndetu gị na nleba anya gị nọ ebe ị hapụrụ ha.',
        'sw': 'Masomo yako, shajara yako na maandishi yako yapo pale ulipoyaacha.',
        'fr': 'Vos leçons, votre journal et vos bilans sont là où vous les avez laissés.',
        'ar': 'دروسك ويومياتك وتسجيلاتك حيث تركتها.',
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
