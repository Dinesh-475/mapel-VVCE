(function (global) {
  'use strict';

  const LANG_KEY = 'maple_lang';
  const SUPPORTED = ['en', 'ta', 'kn', 'hi'];
  const FONT_LINKS = {
    ta: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&display=swap',
    kn: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600;700&display=swap',
    hi: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap',
  };

  // Exact phrase dictionary (English -> { ta, kn, hi })
  const DICT = {
    'DyslexiAide': { ta: 'டிஸ்லெக்ஸியா எய்ட்', kn: 'ಡಿಸ್ಲೆಕ್ಸಿಯಾ ಏಡ್', hi: 'डिस्लेक्सिया एड' },
    'Learn in your way': { ta: 'உங்கள் வழியில் கற்றுக்கொள்ளுங்கள்', kn: 'ನಿಮ್ಮ ರೀತಿಯಲ್ಲಿ ಕಲಿಯಿರಿ', hi: 'अपने तरीके से सीखें' },
    'Home': { ta: 'முகப்பு', kn: 'ಮುಖಪುಟ', hi: 'होम' },
    'Reading Assistant': { ta: 'வாசிப்பு உதவியாளர்', kn: 'ಓದುವ ಸಹಾಯಕ', hi: 'पठन सहायक' },
    'Screening': { ta: 'பரிசோதனை', kn: 'ತಪಾಸಣೆ', hi: 'स्क्रीनिंग' },
    'Visual Story Mode': { ta: 'காட்சி கதை முறை', kn: 'ದೃಶ್ಯ ಕಥೆ ವಿಧಾನ', hi: 'दृश्य कहानी मोड' },
    'Mind Mapping': { ta: 'மன வரைபடம்', kn: 'ಮನಸ್ಸಿನ ನಕ್ಷೆ', hi: 'माइंड मैपिंग' },
    'Phonics Learning': { ta: 'ஒலியியல் கற்றல்', kn: 'ಧ್ವನಿ ಕಲಿಕೆ', hi: 'फ़ोनिक्स सीखना' },
    'Learning Games': { ta: 'கற்றல் விளையாட்டுகள்', kn: 'ಕಲಿಕೆಯ ಆಟಗಳು', hi: 'सीखने के खेल' },
    'Audio Learning': { ta: 'ஒலி கற்றல்', kn: 'ಆಡಿಯೋ ಕಲಿಕೆ', hi: 'ऑडियो सीखना' },
    'Progress': { ta: 'முன்னேற்றம்', kn: 'ಪ್ರಗತಿ', hi: 'प्रगति' },
    'Settings': { ta: 'அமைப்புகள்', kn: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', hi: 'सेटिंग्स' },
    'Daily Goal': { ta: 'தினசரி இலக்கு', kn: 'ದೈನಂದಿನ ಗುರಿ', hi: 'दैनिक लक्ष्य' },
    'Great start! 🎉': { ta: 'சிறந்த தொடக்கம்! 🎉', kn: 'ಉತ್ತಮ ಆರಂಭ! 🎉', hi: 'शानदार शुरुआत! 🎉' },
    'View Progress': { ta: 'முன்னேற்றத்தைக் காண்க', kn: 'ಪ್ರಗತಿ ನೋಡಿ', hi: 'प्रगति देखें' },
    'Maple AI': { ta: 'மேப்பிள் AI', kn: 'ಮೇಪಲ್ AI', hi: 'मेपल AI' },
    'Dyslexia Check': { ta: 'டிஸ்லெக்ஸியா பரிசோதனை', kn: 'ಡಿಸ್ಲೆಕ್ಸಿಯಾ ತಪಾಸಣೆ', hi: 'डिस्लेक्सिया जांच' },
    'Dyslexia Mode': { ta: 'டிஸ்லெக்ஸியா முறை', kn: 'ಡಿಸ್ಲೆಕ್ಸಿಯಾ ಮೋಡ್', hi: 'डिस्लेक्सिया मोड' },
    'Search anything...': { ta: 'எதையும் தேடுங்கள்...', kn: 'ಏನನ್ನಾದರೂ ಹುಡುಕಿ...', hi: 'कुछ भी खोजें...' },
    "Let's make learning easy and fun today.": {
      ta: 'இன்று கற்றலை எளிதாகவும் மகிழ்ச்சியாகவும் மாற்றுவோம்.',
      kn: 'ಇಂದು ಕಲಿಕೆಯನ್ನು ಸುಲಭ ಮತ್ತು ಮಜವಾಗಿ ಮಾಡೋಣ.',
      hi: 'आइए आज सीखने को आसान और मज़ेदार बनाएं।'
    },
    'What would you like to do today?': {
      ta: 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?',
      kn: 'ಇಂದು ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',
      hi: 'आज आप क्या करना चाहेंगे?'
    },
    'NeuroLens AI': { ta: 'நியூரோலென்ஸ் AI', kn: 'ನ್ಯೂರೋಲೆನ್ಸ್ AI', hi: 'न्यूरोलेंस AI' },
    'Smart Reading & Writing Assistant with Eye Tracking.': {
      ta: 'கண் கண்காணிப்புடன் கூடிய ஸ்மார்ட் வாசிப்பு & எழுத்து உதவியாளர்.',
      kn: 'ಕಣ್ಣಿನ ಟ್ರ್ಯಾಕಿಂಗ್‌ನೊಂದಿಗೆ ಸ್ಮಾರ್ಟ್ ಓದುವ ಮತ್ತು ಬರೆಯುವ ಸಹಾಯಕ.',
      hi: 'आई-ट्रैकिंग के साथ स्मार्ट पठन और लेखन सहायक।'
    },
    'Read with focus and comfort. OCR, voice guidance, and custom overlays.': {
      ta: 'கவனத்துடனும் வசதியுடனும் படியுங்கள். குரல் வழிகாட்டி மற்றும் வண்ணத் திரை.',
      kn: 'ಗಮನ ಮತ್ತು ಆರಾಮದೊಂದಿಗೆ ಓದಿ. ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಬಣ್ಣದ ಪರದೆ.',
      hi: 'ध्यान और आराम के साथ पढ़ें। आवाज़ मार्गदर्शन और कस्टम ओवरले।'
    },
    'Turn lessons into animated stories and visual learning films.': {
      ta: 'பாடங்களை அனிமேஷன் கதைகளாகவும் காட்சிப் படங்களாகவும் மாற்றுங்கள்.',
      kn: 'ಪಾಠಗಳನ್ನು ಅನಿಮೇಟೆಡ್ ಕಥೆಗಳು ಮತ್ತು ದೃಶ್ಯ ಚಿತ್ರಗಳಾಗಿ ಪರಿವರ್ತಿಸಿ.',
      hi: 'पाठों को एनिमेटेड कहानियों और दृश्य फिल्मों में बदलें।'
    },
    'Turn complex topics into animated visual stories and maps.': {
      ta: 'கடினமான தலைப்புகளை எளிய மன வரைபடங்களாக மாற்றுங்கள்.',
      kn: 'ಕಠಿಣ ವಿಷಯಗಳನ್ನು ಸುಲಭ ದೃಶ್ಯ ನಕ್ಷೆಗಳಾಗಿ ಪರಿವರ್ತಿಸಿ.',
      hi: 'जटिल विषयों को सरल विज़ुअल मैप में बदलें।'
    },
    'Interactive sounds and letter tracing for easy language learning.': {
      ta: 'எளிய மொழி கற்றலுக்கான ஒலிகள் மற்றும் எழுத்துப் பயிற்சி.',
      kn: 'ಸುಲಭ ಭಾಷಾ ಕಲಿಕೆಗೆ ಧ್ವನಿಗಳು ಮತ್ತು ಅಕ್ಷರ ಅಭ್ಯಾಸ.',
      hi: 'आसान भाषा सीखने के लिए ध्वनियाँ और अक्षर अभ्यास।'
    },
    'Play fun games and improve your skills.': {
      ta: 'மகிழ்ச்சியான விளையாட்டுகளை விளையாடி திறன்களை மேம்படுத்துங்கள்.',
      kn: 'ಮಜವಾದ ಆಟಗಳನ್ನು ಆಡಿ ಮತ್ತು ನಿಮ್ಮ ಕೌಶಲ್ಯಗಳನ್ನು ಬೆಳೆಸಿ.',
      hi: 'मज़ेदार खेल खेलें और अपने कौशल सुधारें।'
    },
    'Comfort & Personalisation': { ta: 'வசதி & தனிப்பயனாக்கம்', kn: 'ಆರಾಮ ಮತ್ತು ವೈಯಕ್ತೀಕರಣ', hi: 'आराम और वैयक्तिकरण' },
    'Customise colours, fonts, line spacing, and eye comfort.': {
      ta: 'நிறங்கள், எழுத்துரு, வரி இடைவெளி மற்றும் கண் வசதியை மாற்றுங்கள்.',
      kn: 'ಬಣ್ಣಗಳು, ಫಾಂಟ್, ಸಾಲಿನ ಅಂತರ ಮತ್ತು ಕಣ್ಣಿನ ಆರಾಮವನ್ನು ಹೊಂದಿಸಿ.',
      hi: 'रंग, फ़ॉन्ट, लाइन स्पेसिंग और आंखों का आराम कस्टमाइज़ करें।'
    },
    'Quick games, b/d spotter, and personalised learning check.': {
      ta: 'எளிய விளையாட்டுகள், b/d அடையாளம் மற்றும் தனிப்பயன் கற்றல் பரிசோதனை.',
      kn: 'ಸರಳ ಆಟಗಳು, b/d ಗುರುತಿಸುವಿಕೆ ಮತ್ತು ವೈಯಕ್ತಿಕ ಕಲಿಕಾ ತಪಾಸಣೆ.',
      hi: 'सरल खेल, b/d पहचान और व्यक्तिगत सीखने की जांच।'
    },
    'My Practice Tasks': { ta: 'என் பயிற்சி பணிகள்', kn: 'ನನ್ನ ಅಭ್ಯಾಸ ಕಾರ್ಯಗಳು', hi: 'मेरे अभ्यास कार्य' },
    'Track your daily exercises and resume paused games.': {
      ta: 'தினசரி பயிற்சிகளைப் பின்தொடர்ந்து நிறுத்திய விளையாட்டுகளைத் தொடருங்கள்.',
      kn: 'ದೈನಂದಿನ ಅಭ್ಯಾಸಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ ಮತ್ತು ನಿಲ್ಲಿಸಿದ ಆಟಗಳನ್ನು ಮುಂದುವರಿಸಿ.',
      hi: 'दैनिक अभ्यास ट्रैक करें और रुके हुए खेल फिर से शुरू करें।'
    },
    'Explore Audio Learning': { ta: 'ஒலி கற்றலைத் திறக்கவும்', kn: 'ಆಡಿಯೋ ಕಲಿಕೆ ತೆರೆಯಿರಿ', hi: 'ऑडियो लर्निंग खोलें' },
    'Continue where you left off': { ta: 'நீங்கள் விட்ட இடத்திலிருந்து தொடருங்கள்', kn: 'ನೀವು ನಿಲ್ಲಿಸಿದಲ್ಲಿಂದ ಮುಂದುವರಿಸಿ', hi: 'जहाँ छोड़ा था वहाँ से जारी रखें' },
    'View All': { ta: 'அனைத்தையும் காண்க', kn: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ', hi: 'सभी देखें' },
    "Today's Recommendation": { ta: 'இன்றைய பரிந்துரை', kn: 'ಇಂದಿನ ಶಿಫಾರಸು', hi: 'आज की सिफारिश' },
    'Short steps every day lead to big changes.': {
      ta: 'தினசரி சிறிய அடிகள் பெரிய மாற்றங்களைத் தரும்.',
      kn: 'ಪ್ರತಿದಿನದ ಸಣ್ಣ ಹೆಜ್ಜೆಗಳು ದೊಡ್ಡ ಬದಲಾವಣೆ ತರುತ್ತವೆ.',
      hi: 'रोज़ के छोटे कदम बड़े बदलाव लाते हैं।'
    },
    'Try a 5-min reading session now!': {
      ta: 'இப்போது 5 நிமிட வாசிப்புப் பயிற்சியை முயற்சிக்கவும்!',
      kn: 'ಈಗ 5 ನಿಮಿಷದ ಓದುವ ಅಭ್ಯಾಸವನ್ನು ಪ್ರಯತ್ನಿಸಿ!',
      hi: 'अभी 5 मिनट का पठन सत्र आज़माएं!'
    },
    'Start Reading': { ta: 'வாசிக்கத் தொடங்குங்கள்', kn: 'ಓದಲು ಪ್ರಾರಂಭಿಸಿ', hi: 'पढ़ना शुरू करें' },
    '← Dyslexia Check': { ta: '← டிஸ்லெக்ஸியா பரிசோதனை', kn: '← ಡಿಸ್ಲೆಕ್ಸಿಯಾ ತಪಾಸಣೆ', hi: '← डिस्लेक्सिया जांच' },
    'My Results': { ta: 'என் முடிவுகள்', kn: 'ನನ್ನ ಫಲಿತಾಂಶಗಳು', hi: 'मेरे परिणाम' },
    'Personalize Your Experience': { ta: 'உங்கள் அனுபவத்தைத் தனிப்பயனாக்குங்கள்', kn: 'ನಿಮ್ಮ ಅನುಭವವನ್ನು ವೈಯಕ್ತೀಕರಿಸಿ', hi: 'अपने अनुभव को वैयक्तिकृत करें' },
    'Edit Comfort & Personalisation Inputs': {
      ta: 'வசதி & தனிப்பயனாக்க உள்ளீடுகளைத் திருத்து',
      kn: 'ಆರಾಮ ಮತ್ತು ವೈಯಕ್ತೀಕರಣ ಆಯ್ಕೆಗಳನ್ನು ತಿದ್ದು',
      hi: 'आराम और वैयक्तिकरण विकल्प संपादित करें'
    },
    'Reset Entire Page to Default': {
      ta: 'முழு பக்கத்தையும் இயல்புநிலைக்கு மீட்டமை',
      kn: 'ಇಡೀ ಪುಟವನ್ನು ಡೀಫಾಲ್ಟ್‌ಗೆ ಮರುಹೊಂದಿಸಿ',
      hi: 'पूरे पृष्ठ को डिफ़ॉल्ट पर रीसेट करें'
    },
    'Progress & Insights': { ta: 'முன்னேற்றம் & நுண்ணறிவுகள்', kn: 'ಪ್ರಗತಿ ಮತ್ತು ಒಳನೋಟಗಳು', hi: 'प्रगति और अंतर्दृष्टि' },
    'Download Report': { ta: 'அறிக்கையைப் பதிவிறக்கு', kn: 'ವರದಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ', hi: 'रिपोर्ट डाउनलोड करें' },
    'Back to Maple': { ta: 'மேப்பிளுக்குத் திரும்பு', kn: 'ಮೇಪಲ್‌ಗೆ ಹಿಂತಿರುಗಿ', hi: 'मेपल पर वापस जाएं' },
    'This is a screening tool. It does not replace a clinical diagnosis. Please share results with a qualified professional.': {
      ta: 'இது ஒரு பரிசோதனைக் கருவி மட்டுமே. மருத்துவ நோயறிதலுக்கு மாற்றல்ல. தகுதியான நிபுணருடன் முடிவுகளைப் பகிரவும்.',
      kn: 'ಇದು ಕೇವಲ ತಪಾಸಣೆ ಸಾಧನವಾಗಿದೆ. ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯಕ್ಕೆ ಬದಲಿಯಲ್ಲ. ದಯವಿಟ್ಟು ಫಲಿತಾಂಶಗಳನ್ನು ತಜ್ಞರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.',
      hi: 'यह एक स्क्रीनिंग टूल है। यह चिकित्सीय निदान का स्थान नहीं लेता है। कृपया परिणाम किसी योग्य विशेषज्ञ के साथ साझा करें।'
    },
  };

  const origTextMap = new WeakMap();
  const origAttrMap = new WeakMap();

  function getSavedLang() {
    try {
      const l = localStorage.getItem(LANG_KEY) || 'en';
      return SUPPORTED.includes(l) ? l : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function ensureScriptFont(lang) {
    const url = FONT_LINKS[lang];
    if (!url) return;
    const id = `maple-font-${lang}`;
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = url;
      document.head.appendChild(link);
    }
  }

  function translateString(str, lang) {
    if (lang === 'en') return str;
    const trimmed = str.trim();
    if (!trimmed) return str;
    const entry = DICT[trimmed];
    if (entry && entry[lang]) {
      return str.replace(trimmed, entry[lang]);
    }
    return str;
  }

  function applyTranslations(lang) {
    if (!document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const tag = node.parentElement?.tagName;
        if (!tag || ['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA'].includes(tag)) return NodeFilter.FILTER_REJECT;
        if (node.parentElement?.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let node;
    while ((node = walker.nextNode())) {
      if (!origTextMap.has(node)) origTextMap.set(node, node.nodeValue);
      const orig = origTextMap.get(node);
      const next = lang === 'en' ? orig : translateString(orig, lang);
      if (node.nodeValue !== next) node.nodeValue = next;
    }

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
      if (!origAttrMap.has(el)) origAttrMap.set(el, el.getAttribute('placeholder'));
      const orig = origAttrMap.get(el);
      const next = lang === 'en' ? orig : translateString(orig, lang);
      if (el.getAttribute('placeholder') !== next) el.setAttribute('placeholder', next);
    });
  }

  const LANG_SHORT = { en: 'EN', ta: 'தமிழ்', kn: 'ಕನ್ನಡ', hi: 'हिन्दी' };

  function syncButtons(lang) {
    document.querySelectorAll('[data-maple-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-maple-lang') === lang;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('active', active);
    });
    const cur = document.getElementById('langCurrentLabel');
    if (cur) cur.textContent = LANG_SHORT[lang] || 'EN';
  }

  function ensureScriptStyles() {
    if (document.getElementById('maple-i18n-style')) return;
    const style = document.createElement('style');
    style.id = 'maple-i18n-style';
    style.textContent = `
      html[data-maple-lang="ta"] body { --font-main: 'Noto Sans Tamil', system-ui, sans-serif; font-family: 'Noto Sans Tamil', system-ui, sans-serif; }
      html[data-maple-lang="kn"] body { --font-main: 'Noto Sans Kannada', system-ui, sans-serif; font-family: 'Noto Sans Kannada', system-ui, sans-serif; }
      html[data-maple-lang="hi"] body { --font-main: 'Noto Sans Devanagari', system-ui, sans-serif; font-family: 'Noto Sans Devanagari', system-ui, sans-serif; }

      html[data-maple-lang="ta"] body.dyslexia-mode,
      html[data-maple-lang="ta"] body.dyslexia-mode .dyslexia-sidebar,
      html[data-maple-lang="ta"] body.dyslexia-mode .scr-card,
      html[data-maple-lang="ta"] body.dyslexia-mode .scr-game-card,
      html[data-maple-lang="ta"] body.dyslexia-mode .feature-card {
        --font-main: 'OpenDyslexic', 'Noto Sans Tamil', sans-serif !important;
        font-family: 'OpenDyslexic', 'Noto Sans Tamil', sans-serif !important;
        letter-spacing: 0.05em !important;
        word-spacing: 0.14em !important;
        line-height: 1.85 !important;
      }

      html[data-maple-lang="kn"] body.dyslexia-mode,
      html[data-maple-lang="kn"] body.dyslexia-mode .dyslexia-sidebar,
      html[data-maple-lang="kn"] body.dyslexia-mode .scr-card,
      html[data-maple-lang="kn"] body.dyslexia-mode .scr-game-card,
      html[data-maple-lang="kn"] body.dyslexia-mode .feature-card {
        --font-main: 'OpenDyslexic', 'Noto Sans Kannada', sans-serif !important;
        font-family: 'OpenDyslexic', 'Noto Sans Kannada', sans-serif !important;
        letter-spacing: 0.05em !important;
        word-spacing: 0.14em !important;
        line-height: 1.85 !important;
      }

      html[data-maple-lang="hi"] body.dyslexia-mode,
      html[data-maple-lang="hi"] body.dyslexia-mode .dyslexia-sidebar,
      html[data-maple-lang="hi"] body.dyslexia-mode .scr-card,
      html[data-maple-lang="hi"] body.dyslexia-mode .scr-game-card,
      html[data-maple-lang="hi"] body.dyslexia-mode .feature-card {
        --font-main: 'OpenDyslexic', 'Noto Sans Devanagari', sans-serif !important;
        font-family: 'OpenDyslexic', 'Noto Sans Devanagari', sans-serif !important;
        letter-spacing: 0.05em !important;
        word-spacing: 0.14em !important;
        line-height: 1.85 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function setLanguage(lang) {
    const next = SUPPORTED.includes(lang) ? lang : 'en';
    try { localStorage.setItem(LANG_KEY, next); } catch (_) {}
    document.documentElement.lang = next;
    document.documentElement.setAttribute('data-maple-lang', next);
    ensureScriptStyles();

    if (next !== 'en') {
      ensureScriptFont(next);
    }

    applyTranslations(next);
    syncButtons(next);
  }

  function init() {
    const lang = getSavedLang();
    if (lang !== 'en') {
      setLanguage(lang);
    } else {
      syncButtons('en');
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest?.('[data-maple-lang]');
      if (!btn) return;
      const chosen = btn.getAttribute('data-maple-lang');
      const current = getSavedLang();
      // Clicking the active non-English language toggles it off back to English
      setLanguage(chosen === current && chosen !== 'en' ? 'en' : chosen);
    });

    // Re-apply after async hydration (e.g. sidebar or /api/me)
    let timer = null;
    new MutationObserver(() => {
      if (getSavedLang() === 'en') return;
      clearTimeout(timer);
      timer = setTimeout(() => applyTranslations(getSavedLang()), 80);
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.MapleI18n = { setLanguage, getSavedLang };
})(window);
