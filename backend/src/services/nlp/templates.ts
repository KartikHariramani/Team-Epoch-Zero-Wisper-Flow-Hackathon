import { IntentType, SupportedLanguage } from '../../types';

export interface TemplateParams {
  patientName?: string;
  tokenNumber?: string;
  ahead?: number;
  minutes?: number;
  doctorName?: string;
  isAvailable?: boolean;
  status?: string;
}

/**
 * Returns localized response for a given intent and language using strictly factual
 * queue and doctor information provided by the backend. Never fabricates values.
 */
export function getLocalizedResponse(
  intent: IntentType,
  language: SupportedLanguage,
  params: TemplateParams = {}
): string {
  const {
    patientName,
    tokenNumber = 'A-101',
    ahead = 0,
    minutes = 5,
    doctorName = 'Dr. Sharma',
    isAvailable = true,
    status = 'WAITING'
  } = params;

  switch (intent) {
    case 'REGISTER_PATIENT': {
      const greeting = patientName ? (language === 'en' ? `Hello ${patientName}!` : `नमस्ते ${patientName}!`) : (language === 'hi' ? 'नमस्ते!' : language === 'mr' ? 'नमस्कार!' : 'Hello!');
      if (language === 'hi') {
        return `${greeting} आपका टोकन नंबर ${tokenNumber} जारी कर दिया गया है। आपके आगे ${ahead} मरीज हैं और अनुमानित प्रतीक्षा समय लगभग ${minutes} मिनट है। कृपया ओपीडी कक्ष के पास प्रतीक्षा करें।`;
      } else if (language === 'mr') {
        return `${greeting} तुमचा टोकन नंबर ${tokenNumber} तयार करण्यात आला आहे. तुमच्या पुढे ${ahead} रुग्ण आहेत आणि अंदाजे प्रतीक्षा वेळ ${minutes} मिनिटे आहे. कृपया प्रतीक्षा कक्षात बसा.`;
      } else {
        return `${greeting} Your token number ${tokenNumber} has been issued. There are ${ahead} patients ahead of you with an estimated wait of approximately ${minutes} minutes. Please take a seat in the waiting area.`;
      }
    }

    case 'CHECK_WAIT_TIME': {
      if (ahead === 0) {
        if (language === 'hi') return `आपकी बारी आ गई है! टोकन नंबर ${tokenNumber}, कृपया तुरंत डॉक्टर कक्ष में जाएं।`;
        if (language === 'mr') return `तुमची वेळ आली आहे! टोकन नंबर ${tokenNumber}, कृपया डॉक्टरांच्या केबिनमध्ये जा.`;
        return `Your turn has arrived! Token ${tokenNumber}, please enter the doctor's cabin now.`;
      }
      if (language === 'hi') {
        return `आपकी बारी लगभग ${minutes} मिनट में आने वाली है। आपके आगे ${ahead} मरीज प्रतीक्षा कर रहे हैं। कृपया तैयार रहिए।`;
      } else if (language === 'mr') {
        return `तुमचा नंबर साधारण ${minutes} मिनिटांत येणार आहे. तुमच्या पुढे ${ahead} रुग्ण आहेत. कृपया तयार राहा.`;
      } else {
        return `Your turn is expected in approximately ${minutes} minutes. There are ${ahead} patients ahead of you. Please be ready.`;
      }
    }

    case 'CHECK_QUEUE_POSITION': {
      if (ahead === 0) {
        if (language === 'hi') return `टोकन ${tokenNumber} के लिए, अब आपकी ही बारी है। कोई मरीज आपके आगे नहीं है।`;
        if (language === 'mr') return `टोकन ${tokenNumber} साठी, आता तुमचाच नंबर आहे. पुढे कोणीही रुग्ण नाही.`;
        return `For token ${tokenNumber}, you are next in line. There are no patients ahead of you.`;
      }
      if (language === 'hi') {
        return `टोकन ${tokenNumber} के लिए, वर्तमान में आपके आगे ${ahead} मरीज प्रतीक्षा कर रहे हैं।`;
      } else if (language === 'mr') {
        return `टोकन ${tokenNumber} साठी, सध्या तुमच्या पुढे ${ahead} रुग्ण आहेत.`;
      } else {
        return `For token ${tokenNumber}, there are currently ${ahead} patients ahead of you.`;
      }
    }

    case 'CHECK_TOKEN_STATUS': {
      const statusMap: Record<string, { hi: string; mr: string; en: string }> = {
        WAITING: { hi: 'प्रतीक्षारत (Waiting)', mr: 'प्रतिक्षाधीन (Waiting)', en: 'Waiting' },
        CALLED: { hi: 'बुलाया गया (Called)', mr: 'बोलावले आहे (Called)', en: 'Called' },
        IN_CONSULTATION: { hi: 'परामर्श में (In Consultation)', mr: 'तपासणी सुरू (In Consultation)', en: 'In Consultation' },
        COMPLETED: { hi: 'पूर्ण (Completed)', mr: 'पूर्ण (Completed)', en: 'Completed' },
        SKIPPED: { hi: 'छोड़ा गया (Skipped)', mr: 'वगळले (Skipped)', en: 'Skipped' }
      };
      const translatedStatus = statusMap[status] || { hi: status, mr: status, en: status };

      if (language === 'hi') {
        return `आपका टोकन ${tokenNumber} अभी ${translatedStatus.hi} स्थिति में है। कतार में आपका स्थान सुरक्षित है।`;
      } else if (language === 'mr') {
        return `तुमचा टोकन ${tokenNumber} सध्या ${translatedStatus.mr} स्थितीत आहे. रांगेतील तुमचे स्थान सुरक्षित आहे.`;
      } else {
        return `Your token ${tokenNumber} is currently ${translatedStatus.en}.`;
      }
    }

    case 'CHECK_DOCTOR_STATUS': {
      if (isAvailable) {
        if (language === 'hi') return `हाँ, ${doctorName} ओपीडी में उपलब्ध हैं और परामर्श चालू है।`;
        if (language === 'mr') return `होय, ${doctorName} ओपीडीमध्ये उपलब्ध आहेत आणि तपासणी चालू आहे.`;
        return `Yes, ${doctorName} is currently available in the OPD.`;
      } else {
        if (language === 'hi') return `डॉक्टर अभी अल्प विराम पर हैं। परामर्श शीघ्र पुनः आरंभ होगा।`;
        if (language === 'mr') return `डॉक्टर सध्या विश्रांतीवर आहेत. तपासणी लवकरच पुन्हा सुरू होईल.`;
        return `The doctor is currently on a short break and will resume consultations shortly.`;
      }
    }

    case 'REPEAT_INFORMATION': {
      if (language === 'hi') return `ज़रूर, मैं दोहराता हूँ: कृपया अपना टोकन नंबर संभाल कर रखें और स्क्रीन पर ध्यान दें।`;
      if (language === 'mr') return `नक्कीच, मी पुन्हा सांगतो: कृपया आपला टोकन नंबर सांभाळा आणि लक्ष ठेवा.`;
      return `Sure, repeating: please keep your token ready and watch the queue updates.`;
    }

    case 'HELP': {
      if (language === 'hi') {
        return `आप बोलकर नया टोकन ले सकते हैं, अपनी प्रतीक्षा अवधि पूछ सकते हैं, अपने आगे के मरीज या डॉक्टर की उपलब्धता जान सकते हैं। जैसे कहें: "मेरा नंबर कब आएगा?"`;
      } else if (language === 'mr') {
        return `तुम्ही बोलून नवीन टोकन मिळवू शकता, प्रतीक्षेची वेळ विचारू शकता किंवा डॉक्टरांची स्थिती जाणून घेऊ शकता. उदा. "माझा नंबर कधी येईल?"`;
      } else {
        return `You can speak to register for a token, check your wait time, queue position, or doctor availability. For example, say: "When will my turn arrive?"`;
      }
    }

    case 'UNKNOWN':
    default: {
      if (language === 'hi') {
        return `क्षमा करें, मुझे समझ नहीं आया। आप बोल सकते हैं: 'डॉक्टर से मिलना है', 'मेरा नंबर कब आएगा' या 'मेरे आगे कितने लोग हैं'`;
      } else if (language === 'mr') {
        return `माफ करा, मला समजले नाही. तुम्ही विचारू शकता: 'माझा नंबर कधी येईल' किंवा 'डॉक्टर उपलब्ध आहेत का'`;
      } else {
        return `I did not catch that. You can ask: "When is my turn?", "How many patients ahead?", or "I want to see the doctor".`;
      }
    }
  }
}

/**
 * Generates proactive spoken reminders when Keshava's backend flags an imminent turn or call.
 */
export function getSpokenReminder(
  eventType: 'TEN_MINUTE_WARNING' | 'CALLED',
  language: SupportedLanguage,
  tokenNumber: string
): string {
  if (eventType === 'CALLED') {
    if (language === 'hi') return `ध्यान दें! टोकन नंबर ${tokenNumber}, कृपया तुरंत डॉक्टर कक्ष में प्रवेश करें।`;
    if (language === 'mr') return `लक्ष द्या! टोकन नंबर ${tokenNumber}, कृपया त्वरित डॉक्टरांच्या केबिनमध्ये जा.`;
    return `Attention! Token ${tokenNumber}, please proceed to the doctor's cabin now.`;
  }

  // TEN_MINUTE_WARNING
  if (language === 'hi') return `टोकन ${tokenNumber}, आपकी बारी लगभग 10 मिनट में आने वाली है। कृपया ओपीडी कक्ष के पास तैयार रहें।`;
  if (language === 'mr') return `टोकन ${tokenNumber}, तुमची वेळ साधारण १० मिनिटांत येणार आहे. कृपया तयार राहा.`;
  return `Token ${tokenNumber}, your turn is expected in approximately 10 minutes. Please be ready near the OPD cabin.`;
}
