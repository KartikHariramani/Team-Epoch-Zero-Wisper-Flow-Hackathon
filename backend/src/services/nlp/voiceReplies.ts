import { IntentType, QueueStatusResponse, SupportedLanguage } from '../../types';

type L = Record<SupportedLanguage, string>;
const pick = (lang: SupportedLanguage, m: L) => m[lang] || m.en;
/** Read digits one by one so a spoken PIN is unambiguous. */
const spell = (s: string) => s.split('').join(' ');

export const R = {
  needName: (lang: SupportedLanguage) => pick(lang, {
    en: 'To get a token, please tell me the patient name. For example: "My name is Ramesh".',
    hi: 'टोकन लेने के लिए कृपया मरीज का नाम बताइए। जैसे: "मेरा नाम रमेश है"।',
    mr: 'टोकन घेण्यासाठी कृपया रुग्णाचे नाव सांगा. उदा. "माझे नाव रमेश आहे".'
  }),
  needToken: (lang: SupportedLanguage) => pick(lang, {
    en: 'I could not find your token. Please get a new token, or enter your token number and 4-digit PIN from your slip.',
    hi: 'आपका टोकन नहीं मिला। कृपया नया टोकन लें, या पर्ची से अपना टोकन नंबर और 4 अंकों का पिन दर्ज करें।',
    mr: 'तुमचा टोकन सापडला नाही. कृपया नवीन टोकन घ्या, किंवा स्लिपवरील टोकन नंबर आणि 4 अंकी पिन टाका.'
  }),
  staffOnly: (lang: SupportedLanguage) => pick(lang, {
    en: 'Tokens are issued at the reception desk. Please meet the receptionist.',
    hi: 'टोकन रिसेप्शन डेस्क पर दिए जाते हैं। कृपया रिसेप्शन पर मिलें।',
    mr: 'टोकन रिसेप्शन डेस्कवर दिले जातात. कृपया रिसेप्शनला भेटा.'
  }),
  alreadyHave: (lang: SupportedLanguage, tn: string) => pick(lang, {
    en: `You already have token ${tn}. Ask me about your wait time or position.`,
    hi: `आपके पास पहले से टोकन ${tn} है। आप अपनी प्रतीक्षा या स्थिति पूछ सकते हैं।`,
    mr: `तुमच्याकडे आधीच टोकन ${tn} आहे. तुम्ही प्रतीक्षा वेळ किंवा स्थान विचारू शकता.`
  }),
  registered: (lang: SupportedLanguage, name: string, tn: string, pin: string, ahead: number, minutes: number, doctor: string, room: string) => pick(lang, {
    en: `Hello ${name}. Your token is ${tn}, for ${doctor} in ${room}. ${ahead} patients are ahead of you, about ${minutes} minutes. Your PIN is ${spell(pin)}. Please keep it safe.`,
    hi: `नमस्ते ${name}। आपका टोकन ${tn} है, ${room} में ${doctor} के लिए। आपके आगे ${ahead} मरीज हैं, लगभग ${minutes} मिनट। आपका पिन ${spell(pin)} है। कृपया इसे सुरक्षित रखें।`,
    mr: `नमस्कार ${name}. तुमचा टोकन ${tn} आहे, ${room} मध्ये ${doctor} यांच्यासाठी. तुमच्या पुढे ${ahead} रुग्ण आहेत, सुमारे ${minutes} मिनिटे. तुमचा पिन ${spell(pin)} आहे. कृपया तो सुरक्षित ठेवा.`
  }),

  /** Status-aware answers for the three personal queue intents. Never invents numbers. */
  patient: (intent: IntentType, lang: SupportedLanguage, s: QueueStatusResponse): string => {
    const tn = s.tokenNumber || '';
    const room = s.roomLabel || (lang === 'en' ? 'the doctor room' : 'डॉक्टर कक्ष');
    switch (s.status) {
      case 'CALLED': return pick(lang, {
        en: `Token ${tn}, it is your turn. Please go to ${room} now.`,
        hi: `टोकन ${tn}, आपकी बारी है। कृपया अभी ${room} में जाइए।`,
        mr: `टोकन ${tn}, तुमची पाळी आहे. कृपया आता ${room} मध्ये जा.`
      });
      case 'IN_CONSULTATION': return pick(lang, {
        en: `Token ${tn}: your consultation is in progress.`,
        hi: `टोकन ${tn}: आपकी जाँच चल रही है।`,
        mr: `टोकन ${tn}: तुमची तपासणी सुरू आहे.`
      });
      case 'COMPLETED': return pick(lang, {
        en: `Token ${tn}: your consultation is complete. Take care.`,
        hi: `टोकन ${tn}: आपकी जाँच पूरी हो गई है। अपना ध्यान रखें।`,
        mr: `टोकन ${tn}: तुमची तपासणी पूर्ण झाली आहे. काळजी घ्या.`
      });
      case 'CANCELLED': return pick(lang, {
        en: `Token ${tn} was cancelled. Please meet reception if this is a mistake.`,
        hi: `टोकन ${tn} रद्द हो गया है। यदि यह गलती है तो रिसेप्शन पर मिलें।`,
        mr: `टोकन ${tn} रद्द झाला आहे. चूक असल्यास रिसेप्शनला भेटा.`
      });
      case 'SKIPPED': return pick(lang, {
        en: `Token ${tn} was called but you were not present. Please meet reception to rejoin the queue.`,
        hi: `टोकन ${tn} बुलाया गया था लेकिन आप उपस्थित नहीं थे। कतार में लौटने के लिए रिसेप्शन पर मिलें।`,
        mr: `टोकन ${tn} बोलावला होता पण तुम्ही उपस्थित नव्हता. रांगेत परत येण्यासाठी रिसेप्शनला भेटा.`
      });
      default: break;
    }
    const brk = !s.isDoctorAvailable ? pick(lang, {
      en: ' The doctor is on a short break, so this may take longer.',
      hi: ' डॉक्टर अभी थोड़े विराम पर हैं, इसलिए अधिक समय लग सकता है।',
      mr: ' डॉक्टर सध्या थोड्या विश्रांतीवर आहेत, त्यामुळे अधिक वेळ लागू शकतो.'
    }) : '';
    if (intent === 'CHECK_QUEUE_POSITION') {
      return (s.ahead === 0
        ? pick(lang, { en: `Token ${tn}: you are next in line.`, hi: `टोकन ${tn}: अगली बारी आपकी है।`, mr: `टोकन ${tn}: पुढचा नंबर तुमचा आहे.` })
        : pick(lang, { en: `Token ${tn}: ${s.ahead} patients are ahead of you.`, hi: `टोकन ${tn}: आपके आगे ${s.ahead} मरीज हैं।`, mr: `टोकन ${tn}: तुमच्या पुढे ${s.ahead} रुग्ण आहेत.` })) + brk;
    }
    if (intent === 'CHECK_TOKEN_STATUS') {
      return pick(lang, {
        en: `Token ${tn} is waiting for ${s.doctorName}. ${s.ahead} patients ahead, about ${s.estimatedMinutes} minutes.`,
        hi: `टोकन ${tn} ${s.doctorName} के लिए प्रतीक्षा में है। आगे ${s.ahead} मरीज, लगभग ${s.estimatedMinutes} मिनट।`,
        mr: `टोकन ${tn} ${s.doctorName} यांच्यासाठी प्रतीक्षेत आहे. पुढे ${s.ahead} रुग्ण, सुमारे ${s.estimatedMinutes} मिनिटे.`
      }) + brk;
    }
    // CHECK_WAIT_TIME
    return (s.ahead === 0
      ? pick(lang, {
        en: `Token ${tn}: you are next. About ${Math.max(1, s.estimatedMinutes)} minutes. Please stay near ${room}.`,
        hi: `टोकन ${tn}: अगली बारी आपकी है। लगभग ${Math.max(1, s.estimatedMinutes)} मिनट। कृपया ${room} के पास रहें।`,
        mr: `टोकन ${tn}: पुढचा नंबर तुमचा आहे. सुमारे ${Math.max(1, s.estimatedMinutes)} मिनिटे. कृपया ${room} जवळ थांबा.`
      })
      : pick(lang, {
        en: `Token ${tn}: about ${s.estimatedMinutes} minutes, with ${s.ahead} patients ahead. This is an estimate.`,
        hi: `टोकन ${tn}: लगभग ${s.estimatedMinutes} मिनट, आपके आगे ${s.ahead} मरीज हैं। यह अनुमानित समय है।`,
        mr: `टोकन ${tn}: सुमारे ${s.estimatedMinutes} मिनिटे, तुमच्या पुढे ${s.ahead} रुग्ण आहेत. ही अंदाजे वेळ आहे.`
      })) + brk;
  },

  doctors: (lang: SupportedLanguage, rows: { name: string; room: string; on: boolean }[]) => {
    if (!rows.length) return pick(lang, { en: 'No doctor is rostered right now. Please ask reception.', hi: 'अभी कोई डॉक्टर नियुक्त नहीं है। कृपया रिसेप्शन से पूछें।', mr: 'सध्या कोणताही डॉक्टर नेमलेला नाही. कृपया रिसेप्शनला विचारा.' });
    const on = rows.filter((r) => r.on);
    if (rows.length === 1) {
      const r = rows[0];
      return r.on
        ? pick(lang, { en: `${r.name} is available in ${r.room}.`, hi: `${r.name} ${r.room} में उपलब्ध हैं।`, mr: `${r.name} ${r.room} मध्ये उपलब्ध आहेत.` })
        : pick(lang, { en: `${r.name} is on a short break and will resume soon.`, hi: `${r.name} अभी थोड़े विराम पर हैं, जल्द लौटेंगे।`, mr: `${r.name} सध्या थोड्या विश्रांतीवर आहेत, लवकरच परत येतील.` });
    }
    const names = on.map((r) => `${r.name} (${r.room})`).join(', ');
    return on.length
      ? pick(lang, { en: `${on.length} of ${rows.length} doctors are available: ${names}.`, hi: `${rows.length} में से ${on.length} डॉक्टर उपलब्ध हैं: ${names}।`, mr: `${rows.length} पैकी ${on.length} डॉक्टर उपलब्ध आहेत: ${names}.` })
      : pick(lang, { en: 'All doctors are on a short break right now.', hi: 'अभी सभी डॉक्टर थोड़े विराम पर हैं।', mr: 'सध्या सर्व डॉक्टर थोड्या विश्रांतीवर आहेत.' });
  }
};
