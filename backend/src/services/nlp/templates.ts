import { IntentType, SupportedLanguage } from '../../types';

interface TemplateParams {
  name?: string;
  tokenNumber?: string;
  ahead?: number;
  minutes?: number;
  doctorName?: string;
  isAvailable?: boolean;
}

export function getLocalizedResponse(
  intent: IntentType,
  language: SupportedLanguage,
  params: TemplateParams = {}
): string {
  const { tokenNumber = 'A-101', ahead = 0, minutes = 5, doctorName = 'Dr. Sharma', isAvailable = true } = params;

  switch (intent) {
    case 'REGISTER_PATIENT':
      if (language === 'hi') {
        return `नमस्ते! आपका टोकन नंबर ${tokenNumber} जारी कर दिया गया है। कृपया प्रतीक्षा कक्ष में बैठें।`;
      } else if (language === 'mr') {
        return `नमस्कार! तुमचा टोकन नंबर ${tokenNumber} तयार करण्यात आला आहे. कृपया प्रतीक्षा कक्षात बसा.`;
      } else {
        return `Hello! Your token number ${tokenNumber} has been issued. Please take a seat in the waiting area.`;
      }

    case 'CHECK_WAIT_TIME':
      if (language === 'hi') {
        return `आपकी बारी लगभग ${minutes} मिनट में आने वाली है। आपके आगे ${ahead} मरीज हैं। कृपया तैयार रहिए।`;
      } else if (language === 'mr') {
        return `तुमचा नंबर साधारण ${minutes} मिनिटांत येणार आहे. तुमच्या पुढे ${ahead} रुग्ण आहेत. कृपया तयार राहा.`;
      } else {
        return `Your turn is expected in approximately ${minutes} minutes. There are ${ahead} patients ahead of you. Please be ready.`;
      }

    case 'CHECK_QUEUE_POSITION':
      if (language === 'hi') {
        return `टोकन ${tokenNumber} के लिए, वर्तमान में आपके आगे ${ahead} मरीज प्रतीक्षा कर रहे हैं।`;
      } else if (language === 'mr') {
        return `टोकन ${tokenNumber} साठी, सध्या तुमच्या पुढे ${ahead} रुग्ण प्रतीक्षा करत आहेत.`;
      } else {
        return `For token ${tokenNumber}, there are currently ${ahead} patients waiting ahead of you.`;
      }

    case 'CHECK_TOKEN_STATUS':
      if (language === 'hi') {
        return `आपका टोकन ${tokenNumber} सक्रिय है। कतार में आपका स्थान सुरक्षित है।`;
      } else if (language === 'mr') {
        return `तुमचा टोकन ${tokenNumber} सक्रिय आहे. रांगेतील तुमचे स्थान सुरक्षित आहे.`;
      } else {
        return `Your token ${tokenNumber} is active and valid in the queue.`;
      }

    case 'CHECK_DOCTOR_STATUS':
      if (isAvailable) {
        if (language === 'hi') return `हाँ, ${doctorName} ओपीडी में उपलब्ध हैं और परामर्श चालू है।`;
        if (language === 'mr') return `होय, ${doctorName} ओपीडीमध्ये उपलब्ध आहेत.`;
        return `Yes, ${doctorName} is currently available in the OPD.`;
      } else {
        if (language === 'hi') return `डॉक्टर अभी अल्प विराम पर हैं। परामर्श शीघ्र पुनः आरंभ होगा।`;
        if (language === 'mr') return `डॉक्टर सध्या विश्रांतीवर आहेत. तपासणी लवकरच सुरू होईल.`;
        return `The doctor is currently on a short break and will resume shortly.`;
      }

    case 'REPEAT_INFORMATION':
      if (language === 'hi') return `ज़रूर, मैं दोहराता हूँ: कृपया अपना टोकन नंबर संभाल कर रखें और स्क्रीन पर ध्यान दें।`;
      if (language === 'mr') return `नक्कीच, मी पुन्हा सांगतो: कृपया आपला टोकन नंबर सांभाळा आणि लक्ष ठेवा.`;
      return `Sure, repeating: please keep your token ready and watch the queue updates.`;

    case 'HELP':
      if (language === 'hi') {
        return `आप बोलकर नया टोकन ले सकते हैं, अपनी प्रतीक्षा अवधि पूछ सकते हैं, या डॉक्टर की स्थिति जान सकते हैं।`;
      } else if (language === 'mr') {
        return `तुम्ही बोलून नवीन टोकन मिळवू शकता, प्रतीक्षेची वेळ विचारू शकता किंवा डॉक्टरांची स्थिती जाणून घेऊ शकता.`;
      } else {
        return `You can speak to register for a token, check your waiting time, or inquire about doctor availability.`;
      }

    default:
      if (language === 'hi') {
        return `क्षमा करें, मुझे समझ नहीं आया। आप 'डॉक्टर से मिलना है' या 'मेरा नंबर कब आएगा' बोल सकते हैं।`;
      } else if (language === 'mr') {
        return `माफ करा, मला समजले नाही. तुम्ही 'माझा नंबर कधी येईल' किंवा 'डॉक्टर उपलब्ध आहेत का' विचारू शकता.`;
      } else {
        return `I did not catch that. You can ask "When is my turn?" or "I want to see the doctor".`;
      }
  }
}
