document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('generator-form');
    const timelineContainer = document.getElementById('timeline-container');
    const jsonContainer = document.getElementById('json-container');
    const jsonOutput = document.getElementById('json-output');
    const loading = document.getElementById('loading');
    const loadingText = loading.querySelector('p');
    const btnTimeline = document.getElementById('view-timeline');
    const btnJson = document.getElementById('view-json');
    const copyJsonBtn = document.getElementById('copy-json');
    const downloadJsonBtn = document.getElementById('download-json');
    const runTestsBtn = document.getElementById('run-tests');
    const runTestsPanelBtn = document.getElementById('run-tests-btn');
    const explanationPanel = document.getElementById('explanation-panel');
    const explanationList = document.getElementById('explanation-list');
    const testResults = document.getElementById('test-results');
    const demoBtns = document.querySelectorAll('.demo-btn');

    let currentData = null;

    const supportedLanguages = ['en', 'hi', 'ta', 'te', 'kn', 'ml'];
    const defaultVision = {
        en: 'A realistic, grounded plan is needed for the next role while building confidence steadily.',
        hi: 'अगली भूमिका के लिए एक ठोस और व्यावहारिक योजना चाहिए।',
        ta: 'அடுத்த பங்கு உறுதியாகவும் நடைமுறைமாகவும் வளர்க்க திட்டம் தேவை.',
        te: 'తదుపరి పాత్రకు స్థిరమైన, నిజమైన ప్రణాళిక అవసరం.',
        kn: 'ಮುಂದಿನ ಪಾತ್ರಕ್ಕೆ ನಂಬಿಕೆಯುತ, ಪರಿಣಾಮಕಾರಿಯಾದ ಯೋಜನೆ ಬೇಕು.',
        ml: 'അടുത്ത സ്ഥാനത്തിന് ഉറച്ചയും പ്രായോഗികവുമായ ഒരു പദ്ധതി വേണം.'
    };

    const demoData = {
        cs_student: {
            icp: 'high_wage', current: 'Final Year CS Student', target: 'Software Engineer', urgency: '9', skills: 'Python, React, GitHub', lang: 'en', vision: 'Intimidated by technical interviews. Worried about system design rounds.'
        },
        delivery_partner: {
            icp: 'low_wage', current: 'Delivery Partner', target: 'Data Entry Executive', urgency: '3', skills: 'Smartphone apps, Typing', lang: 'hi', vision: 'Wants office stability and predictable salary. No coding experience.'
        },
        qa_tester: {
            icp: 'high_wage', current: 'Manual QA Tester', target: 'Automation Engineer', urgency: '9', skills: 'Jira, Postman, Basic HTML', lang: 'en', vision: 'Wants to stop doing repetitive manual tests and move into automation workflows.'
        },
        cs_exec: {
            icp: 'high_wage', current: 'Customer Support Executive', target: 'Business Analyst', urgency: '6', skills: 'Excel, Communication', lang: 'ta', vision: 'Tired of calls. Wants to move into a strategic role but lacks technical confidence.'
        },
        bcom_grad: {
            icp: 'low_wage', current: 'BCom Graduate', target: 'HR Executive', urgency: '6', skills: 'Basic English, MS Word', lang: 'te', vision: 'Looking for a stable corporate job. Needs help with interview confidence and email writing.'
        }
    };

    demoBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const selected = demoData[btn.dataset.demo];
            if (!selected) return;
            document.getElementById('icp_type').value = selected.icp;
            document.getElementById('current_role').value = selected.current;
            document.getElementById('target_role').value = selected.target;
            document.getElementById('urgency').value = selected.urgency;
            document.getElementById('skills').value = selected.skills;
            document.getElementById('language').value = selected.lang;
            document.getElementById('vision').value = selected.vision;
        });
    });

    btnTimeline.addEventListener('click', () => {
        btnTimeline.classList.add('active');
        btnJson.classList.remove('active');
        timelineContainer.classList.remove('hidden');
        jsonContainer.classList.add('hidden');
    });

    btnJson.addEventListener('click', () => {
        btnJson.classList.add('active');
        btnTimeline.classList.remove('active');
        jsonContainer.classList.remove('hidden');
        timelineContainer.classList.add('hidden');
    });

    copyJsonBtn.addEventListener('click', () => {
        if (!currentData) return;
        const text = JSON.stringify(currentData, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                const original = copyJsonBtn.textContent;
                copyJsonBtn.textContent = 'Copied!';
                setTimeout(() => copyJsonBtn.textContent = original, 2000);
            });
            return;
        }
        const fallback = document.createElement('textarea');
        fallback.value = text;
        document.body.appendChild(fallback);
        fallback.select();
        document.execCommand('copy');
        document.body.removeChild(fallback);
    });

    downloadJsonBtn.addEventListener('click', () => {
        if (!currentData) return;
        const json = JSON.stringify(currentData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'roadmap_pipeline.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    runTestsBtn.addEventListener('click', () => {
        const results = runInternalTests();
        renderTestResults(results);
    });

    if (runTestsPanelBtn) {
        runTestsPanelBtn.addEventListener('click', () => {
            const results = runInternalTests();
            renderTestResults(results);
        });
    }

    function setFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        clearFieldError(fieldId);
        const error = document.createElement('div');
        error.className = 'input-error';
        error.textContent = message;
        field.parentNode.appendChild(error);
        field.classList.add('invalid');
    }

    function clearFieldError(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        const error = field.parentNode.querySelector('.input-error');
        if (error) error.remove();
        field.classList.remove('invalid');
    }

    function clearAllErrors() {
        clearFieldError('current_role');
        clearFieldError('target_role');
    }

    function sanitizeLanguage(value) {
        return supportedLanguages.includes(value) ? value : 'en';
    }

    function sanitizeUrgency(value) {
        const parsed = parseInt(value, 10);
        return [3, 6, 9].includes(parsed) ? parsed : 6;
    }

    function sanitizeText(value) {
        return (value || '').trim();
    }

    function sanitizeContext(raw) {
        const context = {
            icpType: raw.icpType || 'low_wage',
            currentRole: sanitizeText(raw.currentRole),
            targetRole: sanitizeText(raw.targetRole),
            urgency: sanitizeUrgency(raw.urgency),
            skills: sanitizeText(raw.skills),
            language: sanitizeLanguage(raw.language),
            vision: sanitizeText(raw.vision)
        };

        if (!context.skills) {
            context.skills = context.icpType === 'high_wage' ? 'Basic Coding' : 'Computer Basics';
        }
        if (!context.vision) {
            context.vision = defaultVision[context.language];
        }

        return context;
    }

    function validateFormInputs(raw) {
        clearAllErrors();
        const context = sanitizeContext(raw);

        const errors = [];
        if (!context.currentRole) {
            errors.push({ field: 'current_role', message: 'Please enter your current role.' });
        }
        if (!context.targetRole) {
            errors.push({ field: 'target_role', message: 'Please enter your target role.' });
        }

        errors.forEach(err => setFieldError(err.field, err.message));
        return { context, valid: errors.length === 0 };
    }

    function t(lang, en, hi, ta, te, kn, ml) {
        const map = { hi, ta, te, kn, ml };
        return map[lang] || en;
    }

    function detectTargetRole(role) {
        const key = (role || '').toLowerCase();
        if (/automation engineer|automation|qa|testing|tester/.test(key)) return 'automation';
        if (/software engineer|software developer|developer|software|engineer|backend|frontend|full[- ]stack/.test(key)) return 'software';
        if (/data entry|data entry executive|data analyst|office admin|office assistant|admin/.test(key)) return 'data_entry';
        if (/business analyst|business analysis|analyst|requirement|stakeholder/.test(key)) return 'business_analyst';
        if (/hr executive|human resources|hr|recruiter|talent/.test(key)) return 'hr';
        return 'generic';
    }

    function getSalaryTiers(roleKey, icpType) {
        const high = ['3-4 LPA', '4-5 LPA', '5-6.5 LPA', '6.5-8 LPA', '8-10 LPA', '9-11 LPA', '10-12 LPA'];
        const highAlt = ['3-4 LPA', '4-5 LPA', '5-6.5 LPA', '6.5-8 LPA', '7.5-9 LPA', '8.5-10 LPA', '9.5-11 LPA'];
        const low = ['2-2.5 LPA', '2.5-3 LPA', '3-3.5 LPA', '3.5-4 LPA', '4-4.5 LPA', '4.5-5 LPA', '5-6 LPA'];
        if (icpType === 'high_wage') {
            if (roleKey === 'business_analyst' || roleKey === 'hr') return highAlt;
            return high;
        }
        return low;
    }

            function getRoleTemplates(roleKey, currentRole, targetRole, tool1, lang) {
        const items = [];
        let currentTitles = [];
        let currentUnlocks = [];
        const add = (text) => {
            if (currentTitles.length < 7) { currentTitles.push(text); }
            else { currentUnlocks.push(text); }
        };

        if (roleKey === 'software') {
            add(t(lang, 'Setup Coding Workflow', 'कोडिंग वर्कफ़्लो सेटअप', 'குறியீட்டு பணிச்செயல்முறை அமைப்பு', 'కోడింగ్ వర్క్‌ఫ్లో సెటప్', 'ಕೋಡಿಂಗ್ ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'കോഡിംഗ് വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'API Testing & Debugging', 'API परीक्षण और Debugging', 'API சோதனை மற்றும் பிழை நீக்குதல்', 'API టెస్టింగ్ & డీబగ్గింగ్', 'API ಪರೀಕ್ಷೆ ಮತ್ತು ಡಿಬಗ್ಗಿಂಗ್', 'API ടെസ്റ്റിംഗ് & ഡീബഗിംഗ്'));
            add(t(lang, 'System Reliability', 'सिस्टम विश्वसनीयता', 'அமைப்பின் நம்பகத்தன்மை', 'సిస్టమ్ విశ్వసనీయత', 'ಸಿಸ್ಟಮ್ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'സിസ്റ്റം വിശ്വാസ്യത'));
            add(t(lang, 'Live Portfolio Proof', 'लाइव पोर्टफोलियो प्रमाण', 'நேரடி போர்ட்ஃபோலியோ ஆதாரம்', 'లైవ్ పోర్ట్‌ఫోలియో సాక్ష్యం', 'ಲೈವ್ ಪೋರ್ಟ್ಫೋಲಿಯೊ ಸಾಬೀತು', 'ലൈവ് പോർട്ട്ഫോളിയോ തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into Software Role`, `सॉफ्टवेयर भूमिका में जाएं`, `மென்பொருள் பணிக்கு மாறவும்`, `సాఫ్ట్‌వేర్ పాత్రలోకి మారండి`, `ಸಾಫ್ಟ್ವೇರ್ ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `സോഫ്റ്റ്‌വെയർ റോളിലേക്ക് മാറുക`));

            add(t(lang, `Establish a local coding environment and Git workflow.`, `स्थानीय कोडिंग वातावरण और Git वर्कफ़्लो स्थापित करें।`, `உள்ளூர் குறியீட்டு சூழலையும் Git பணிச்செயல்முறையையும் அமைக்கவும்.`, `స్థానిక కోడింగ్ వాతావరణం మరియు Git వర్క్‌ఫ్లో ఏర్పాటు చేయండి.`, `ಸ್ಥಳೀಯ ಕೋಡಿಂಗ್ ಪರಿಸರ ಮತ್ತು Git ವರ್ಕ್‌ಫ್ಲೋ ಸ್ಥಾಪಿಸಿ.`, `ലോക്കൽ കോഡിംഗ് പരിസ്ഥിതിയും Git വർക്ക്‌ഫ്ലോയും സജ്ജമാക്കുക.`));
            add(t(lang, `Build and run your first application successfully.`, `अपना पहला एप्लिकेशन सफलतापूर्वक बनाएं और चलाएं।`, `உங்கள் முதல் செயலியை வெற்றிகரமாக உருவாக்கி இயக்கவும்.`, `మీ మొదటి అప్లికేషన్‌ను విజయవంతంగా నిర్మించి రన్ చేయండి.`, `ನಿಮ್ಮ ಮೊದಲ ಅಪ್ಲಿಕೇಶನ್ ಅನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನಿರ್ಮಿಸಿ ಮತ್ತು ಚಲಾಯಿಸಿ.`, `നിങ്ങളുടെ ആദ്യത്തെ ആപ്ലിക്കേഷൻ വിജയകരമായി നിർമ്മിക്കുകയും പ്രവർത്തിപ്പിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Connect to an external API and fix common errors.`, `बाहरी API से कनेक्ट करें और सामान्य त्रुटियों को ठीक करें।`, `வெளிப்புற API உடன் இணைத்து பொதுவான பிழைகளைச் சரிசெய்யவும்.`, `బాహ్య APIకి కనెక్ట్ చేసి సాధారణ లోపాలను పరిష్కరించండి.`, `ಬಾಹ್ಯ API ಗೆ ಸಂಪರ್ಕಪಡಿಸಿ ಮತ್ತು ಸಾಮಾನ್ಯ ದೋಷಗಳನ್ನು ಸರಿಪಡಿಸಿ.`, `ഒരു ബാഹ്യ API-ലേക്ക് ബന്ധിപ്പിച്ച് സാധാരണ പിശകുകൾ പരിഹരിക്കുക.`));
            add(t(lang, `Add automated testing to ensure your code won't break.`, `यह सुनिश्चित करने के लिए स्वचालित परीक्षण जोड़ें कि आपका कोड टूटेगा नहीं।`, `உங்கள் குறியீடு முறியாது என்பதை உறுதிப்படுத்த தானியங்கி சோதனையைச் சேர்க்கவும்.`, `మీ కోడ్ బ్రేక్ కాకుండా చూసుకోవడానికి ఆటోమేటెడ్ టెస్టింగ్‌ని జోడించండి.`, `ನಿಮ್ಮ ಕೋಡ್ ಮುರಿಯುವುದಿಲ್ಲ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಲು ಸ್ವಯಂಚಾಲಿತ ಪರೀಕ್ಷೆಯನ್ನು ಸೇರಿಸಿ.`, `നിങ്ങളുടെ കോഡ് തകരാറിലാകില്ലെന്ന് ഉറപ്പാക്കാൻ ഓട്ടോമേറ്റഡ് ടെസ്റ്റിംഗ് ചേർക്കുക.`));
            add(t(lang, `Deploy your app to a live URL for others to use.`, `दूसरों के उपयोग के लिए अपने ऐप को लाइव URL पर परिनियोजित करें।`, `மற்றவர்கள் பயன்படுத்த உங்கள் செயலியை நேரடி URL இல் பயன்படுத்தவும்.`, `ఇతరులు ఉపయోగించడానికి మీ యాప్‌ను లైవ్ URLకి డిప్లాయ్ చేయండి.`, `ಇತರರು ಬಳಸಲು ನಿಮ್ಮ ಅಪ್ಲಿಕೇಶನ್ ಅನ್ನು ಲೈವ್ URL ಗೆ ನಿಯೋಜಿಸಿ.`, `മറ്റുള്ളവർക്ക് ഉപയോഗിക്കാൻ നിങ്ങളുടെ ആപ്പ് ഒരു ലൈവ് URL-ൽ വിന്യസിക്കുക.`));
            add(t(lang, `Rehearse common coding and system design questions.`, `सामान्य कोडिंग और सिस्टम डिज़ाइन प्रश्नों का अभ्यास करें।`, `பொதுவான குறியீட்டு மற்றும் அமைப்பு வடிவமைப்பு கேள்விகளைப் பயிற்சி செய்யவும்.`, `సాధారణ కోడింగ్ మరియు సిస్టమ్ డిజైన్ ప్రశ్నలను సాధన చేయండి.`, `ಸಾಮಾನ್ಯ ಕೋಡಿಂಗ್ ಮತ್ತು ಸಿಸ್ಟಮ್ ವಿನ್ಯಾಸ ಪ್ರಶ್ನೆಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.`, `സാധാരണ കോഡിംഗ്, സിസ്റ്റം ഡിസൈൻ ചോദ്യങ്ങൾ പരിശീലിക്കുക.`));
            add(t(lang, `Finalize your transition with a polished resume and confidence.`, `एक शानदार रिज्यूमे और आत्मविश्वास के साथ अपना संक्रमण पूरा करें।`, `சிறந்த பயோடேட்டா மற்றும் நம்பிக்கையுடன் உங்கள் மாற்றத்தை முடிக்கவும்.`, `మెరుగైన రెజ్యూమె మరియు నమ్మకంతో మీ మార్పును పూర్తి చేయండి.`, `ನಯವಾದ ರೆಸ್ಯೂಮ್ ಮತ್ತು ಆತ್ಮವಿಶ್ವಾಸದೊಂದಿಗೆ ನಿಮ್ಮ ಪರಿವರ್ತನೆಯನ್ನು ಅಂತಿಮಗೊಳಿಸಿ.`, `മികച്ച ബയോഡാറ്റയും ആത്മവിശ്വാസവും ഉപയോഗിച്ച് നിങ്ങളുടെ മാറ്റം പൂർത്തിയാക്കുക.`));
        } else if (roleKey === 'automation') {
            add(t(lang, 'Setup QA Workflow', 'QA वर्कफ़्लो सेटअप', 'QA பணிச்செயல்முறை அமைப்பு', 'QA వర్క్‌ఫ్లో సెటప్', 'QA ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'QA വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'API Testing & Debugging', 'API परीक्षण और Debugging', 'API சோதனை மற்றும் பிழை நீக்குதல்', 'API టెస్టింగ్ & డీబగ్గింగ్', 'API ಪರೀಕ್ಷೆ ಮತ್ತು ಡಿಬಗ್ಗಿಂಗ್', 'API ടെസ്റ്റിംഗ് & ഡീബഗിംഗ്'));
            add(t(lang, 'Automation Reliability', 'ऑटोमेशन विश्वसनीयता', 'தானியக்க நம்பகத்தன்மை', 'ఆటోమేషన్ విశ్వసనీయత', 'ಆಟೋಮೇಶನ್ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'ഓട്ടോമേഷൻ വിശ്വാസ്യത'));
            add(t(lang, 'Live Test Case Proof', 'लाइव टेस्ट केस प्रमाण', 'நேரடி சோதனை வழக்கு ஆதாரம்', 'లైవ్ టెస్ట్ కేస్ సాక్ష్యం', 'ಲೈವ್ ಟೆಸ್ಟ್ ಕೇಸ್ ಸಾಬೀತು', 'ലൈവ് ടെസ്റ്റ് കേസ് തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into Automation Role`, `ऑटोमेशन भूमिका में जाएं`, `தானியக்கப் பணிக்கு மாறவும்`, `ఆటోమేషన్ పాత్రలోకి మారండి`, `ಆಟೋಮೇಶನ್ ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `ഓട്ടോമേഷൻ റോളിലേക്ക് മാറുക`));

            add(t(lang, `Configure your local testing tools and test runners.`, `अपने स्थानीय परीक्षण उपकरण और परीक्षण धावक कॉन्फ़िगर करें।`, `உங்கள் உள்ளூர் சோதனை கருவிகள் மற்றும் ரன்னர்களை உள்ளமைக்கவும்.`, `మీ స్థానిక టెస్టింగ్ టూల్స్ మరియు రన్నర్‌లను కాన్ఫిగర్ చేయండి.`, `ನಿಮ್ಮ ಸ್ಥಳೀಯ ಪರೀಕ್ಷಾ ಸಾಧನಗಳು ಮತ್ತು ರನ್ನರ್‌ಗಳನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಿ.`, `നിങ്ങളുടെ ലോക്കൽ ടെസ്റ്റിംഗ് ടൂളുകളും റണ്ണറുകളും ക്രമീകരിക്കുക.`));
            add(t(lang, `Write and run your first automated test script.`, `अपनी पहली स्वचालित परीक्षण स्क्रिप्ट लिखें और चलाएं।`, `உங்கள் முதல் தானியங்கி சோதனை ஸ்கிரிப்டை எழுதி இயக்கவும்.`, `మీ మొదటి ఆటోమేటెడ్ టెస్ట్ స్క్రిప్ట్‌ని రాసి అమలు చేయండి.`, `ನಿಮ್ಮ ಮೊದಲ ಸ್ವಯಂಚಾಲಿತ ಪರೀಕ್ಷಾ ಸ್ಕ್ರಿಪ್ಟ್ ಅನ್ನು ಬರೆಯಿರಿ ಮತ್ತು ಚಲಾಯಿಸಿ.`, `നിങ്ങളുടെ ആദ്യത്തെ ഓട്ടോമേറ്റഡ് ടെസ്റ്റ് സ്ക്രിപ്റ്റ് എഴുതുകയും പ്രവർത്തിപ്പിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Validate API endpoints and handle failed assertions.`, `API समापन बिंदुओं को मान्य करें और विफल दावों को संभालें।`, `API எண்ட்பாயிண்ட்களை சரிபார்த்து தோல்வியுற்ற உறுதிமொழிகளை கையாளவும்.`, `API ఎండ్‌పాయింట్‌లను ధృవీకరించండి మరియు విఫలమైన అసెర్షన్‌లను నిర్వహించండి.`, `API ಎಂಡ್‌ಪಾಯಿಂಟ್‌ಗಳನ್ನು ಮೌಲ್ಯೀಕರಿಸಿ ಮತ್ತು ವಿಫಲವಾದ ಪ್ರತಿಪಾದನೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.`, `API എൻഡ്‌പോയിന്റുകൾ സാധൂകരിക്കുകയും പരാജയപ്പെട്ട ഉറപ്പുകൾ കൈകാര്യം ചെയ്യുകയും ചെയ്യുക.`));
            add(t(lang, `Implement retry logic and reporting for stable pipelines.`, `स्थिर पाइपलाइनों के लिए पुनः प्रयास तर्क और रिपोर्टिंग लागू करें।`, `நிலையான பைப்லைன்களுக்கான மறுமுயற்சி தர்க்கம் மற்றும் அறிக்கையிடலை செயல்படுத்தவும்.`, `స్థిరమైన పైప్‌లైన్‌ల కోసం రీట్రై లాజిక్ మరియు రిపోర్టింగ్‌ను అమలు చేయండి.`, `ಸ್ಥಿರ ಪೈಪ್‌ಲೈನ್‌ಗಳಿಗಾಗಿ ಮರುಪ್ರಯತ್ನ ತರ್ಕ ಮತ್ತು ವರದಿ ಮಾಡುವಿಕೆಯನ್ನು ಅಳವಡಿಸಿ.`, `സ്ഥിരതയുള്ള പൈപ്പ്ലൈനുകൾക്കായി റീട്രൈ ലോജിക്കും റിപ്പോർട്ടിംഗും നടപ്പിലാക്കുക.`));
            add(t(lang, `Automate a complex user journey as a portfolio piece.`, `पोर्टफोलियो के रूप में एक जटिल उपयोगकर्ता यात्रा को स्वचालित करें।`, `போர்ட்ஃபோலியோ பகுதியாக ஒரு சிக்கலான பயனர் பயணத்தை தானியக்கமாக்குங்கள்.`, `పోర్ట్‌ఫోలియో పీస్‌గా సంక్లిష్టమైన వినియోగదారు ప్రయాణాన్ని ఆటోమేట్ చేయండి.`, `ಪೋರ್ಟ್‌ಫೋಲಿಯೋ ತುಣುಕಾಗಿ ಸಂಕೀರ್ಣ ಬಳಕೆದಾರ ಪ್ರಯಾಣವನ್ನು ಸ್ವಯಂಚಾಲಿತಗೊಳಿಸಿ.`, `പോർട്ട്ഫോളിയോ ഭാഗമായി സങ്കീർണ്ണമായ ഉപയോക്തൃ യാത്ര ഓട്ടോമേറ്റ് ചെയ്യുക.`));
            add(t(lang, `Rehearse testing scenarios and debugging questions.`, `परीक्षण परिदृश्यों और डिबगिंग प्रश्नों का अभ्यास करें।`, `சோதனை காட்சிகள் மற்றும் பிழைதிருத்த கேள்விகளைப் பயிற்சி செய்யவும்.`, `టెస్టింగ్ దృశ్యాలు మరియు డీబగ్గింగ్ ప్రశ్నలను సాధన చేయండి.`, `ಪರೀಕ್ಷಾ ಸನ್ನಿವೇಶಗಳು ಮತ್ತು ಡೀಬಗ್ ಮಾಡುವ ಪ್ರಶ್ನೆಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.`, `ടെസ്റ്റിംഗ് സാഹചര്യങ്ങളും ഡീബഗ്ഗിംഗ് ചോദ്യങ്ങളും പരിശീലിക്കുക.`));
            add(t(lang, `Finalize your transition with a complete testing portfolio.`, `पूर्ण परीक्षण पोर्टफोलियो के साथ अपना संक्रमण पूरा करें।`, `முழுமையான சோதனை போர்ட்ஃபோலியோவுடன் உங்கள் மாற்றத்தை முடிக்கவும்.`, `పూర్తి టెస్టింగ్ పోర్ట్‌ఫోలియోతో మీ పరివర్తనను ముగించండి.`, `ಸಂಪೂರ್ಣ ಪರೀಕ್ಷಾ ಪೋರ್ಟ್‌ಫೋಲಿಯೊದೊಂದಿಗೆ ನಿಮ್ಮ ಪರಿವರ್ತನೆಯನ್ನು ಅಂತಿಮಗೊಳಿಸಿ.`, `ഒരു സമ്പൂർണ്ണ ടെസ്റ്റിംഗ് പോർട്ട്ഫോളിയോ ഉപയോഗിച്ച് നിങ്ങളുടെ മാറ്റം പൂർത്തിയാക്കുക.`));
        } else if (roleKey === 'data_entry') {
            add(t(lang, 'Setup Tool Workflow', 'टूल वर्कफ़्लो सेटअप', 'கருவி பணிச்செயல்முறை அமைப்பு', 'టూల్ వర్క్‌ఫ్లో సెటప్', 'ಟೂಲ್ ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'ടൂൾ വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'Data Accuracy & Review', 'डेटा सटीकता और समीक्षा', 'தரவு துல்லியம் மற்றும் மதிப்பாய்வு', 'డేటా ఖచ్చితత్వం & సమీక్ష', 'ಡೇಟಾ ನಿಖರತೆ ಮತ್ತು ವಿಮರ್ಶೆ', 'ഡാറ്റ കൃത്യതയും അവലോകനവും'));
            add(t(lang, 'Workflow Reliability', 'वर्कफ़्लो विश्वसनीयता', 'பணிச்செயல்முறை நம்பகத்தன்மை', 'వర్క్‌ఫ్లో విశ్వసనీయత', 'ವರ್ಕ್‌ಫ್ಲೋ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'വർക്ക്‌ഫ്ലോ വിശ്വാസ്യത'));
            add(t(lang, 'Live Record Proof', 'लाइव रिकॉर्ड प्रमाण', 'நேரடி பதிவு ஆதாரம்', 'లైవ్ రికార్డ్ సాక్ష్యం', 'ಲೈವ್ ರೆಕಾರ್ಡ್ ಸಾಬೀತು', 'ലൈവ് റെക്കോർഡ് തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into Office Role`, `ऑफ़िस भूमिका में जाएं`, `அலுவலகப் பணிக்கு மாறவும்`, `ఆఫీస్ పాత్రలోకి మారండి`, `ಆಫೀಸ್ ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `ഓഫീസ് റോളിലേക്ക് മാറുക`));

            add(t(lang, `Familiarize yourself with core office suites and data formats.`, `मुख्य ऑफिस सूट और डेटा स्वरूपों से परिचित हों।`, `முக்கிய அலுவலகத் தொகுப்புகள் மற்றும் தரவு வடிவங்களை அறிந்து கொள்ளுங்கள்.`, `ప్రధాన ఆఫీస్ సూట్‌లు మరియు డేటా ఫార్మాట్‌ల గురించి తెలుసుకోండి.`, `ಪ್ರಮುಖ ಕಚೇರಿ ಸೂಟ್‌ಗಳು ಮತ್ತು ಡೇಟಾ ಸ್ವರೂಪಗಳೊಂದಿಗೆ ಪರಿಚಿತರಾಗಿ.`, `പ്രധാന ഓഫീസ് സ്യൂട്ടുകളും ഡാറ്റാ ഫോർമാറ്റുകളും പരിചയപ്പെടുക.`));
            add(t(lang, `Successfully complete your first complex data entry task.`, `अपना पहला जटिल डेटा प्रविष्टि कार्य सफलतापूर्वक पूरा करें।`, `உங்கள் முதல் சிக்கலான தரவு உள்ளீட்டுப் பணியை வெற்றிகரமாக முடிக்கவும்.`, `మీ మొదటి సంక్లిష్ట డేటా ఎంట్రీ పనిని విజయవంతంగా పూర్తి చేయండి.`, `ನಿಮ್ಮ ಮೊದಲ ಸಂಕೀರ್ಣ ಡೇಟಾ ನಮೂದು ಕಾರ್ಯವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ.`, `നിങ്ങളുടെ ആദ്യത്തെ സങ്കീർണ്ണമായ ഡാറ്റാ എൻട്രി ടാസ്ക് വിജയകരമായി പൂർത്തിയാക്കുക.`));
            add(t(lang, `Review data for anomalies and maintain strict accuracy limits.`, `विसंगतियों के लिए डेटा की समीक्षा करें और सख्त सटीकता सीमाएं बनाए रखें।`, `முரண்பாடுகளுக்கான தரவை மதிப்பாய்வு செய்து கடுமையான துல்லிய வரம்புகளைப் பராமரிக்கவும்.`, `అసాధారణతల కోసం డేటాను సమీక్షించండి మరియు ఖచ్చితమైన పరిమితులను నిర్వహించండి.`, `ವೈಪರೀತ್ಯಗಳಿಗಾಗಿ ಡೇಟಾವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಕಟ್ಟುನಿಟ್ಟಾದ ನಿಖರತೆಯ ಮಿತಿಗಳನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ.`, `അപാകതകൾക്കായി ഡാറ്റ അവലോകനം ചെയ്യുകയും കർശനമായ കൃത്യത പരിധികൾ നിലനിർത്തുകയും ചെയ്യുക.`));
            add(t(lang, `Implement simple macros or shortcuts to speed up daily work.`, `दैनिक कार्य को गति देने के लिए सरल मैक्रोज़ या शॉर्टकट लागू करें।`, `அன்றாட வேலைகளை விரைவுபடுத்த எளிய மேக்ரோக்கள் அல்லது குறுக்குவழிகளைச் செயல்படுத்தவும்.`, `రోజువారీ పనిని వేగవంతం చేయడానికి సాధారణ మాక్రోలు లేదా సత్వరమార్గాలను అమలు చేయండి.`, `ದೈನಂದಿನ ಕೆಲಸವನ್ನು ವೇಗಗೊಳಿಸಲು ಸರಳ ಮ್ಯಾಕ್ರೋಗಳು ಅಥವಾ ಶಾರ್ಟ್‌ಕಟ್‌ಗಳನ್ನು ಅಳವಡಿಸಿ.`, `ദൈനംദിന ജോലികൾ വേഗത്തിലാക്കാൻ ലളിതമായ മാക്രോകളോ കുറുക്കുവഴികളോ നടപ്പിലാക്കുക.`));
            add(t(lang, `Compile a pristine sample report demonstrating your organization.`, `अपने संगठन का प्रदर्शन करने वाली एक उत्कृष्ट नमूना रिपोर्ट संकलित करें।`, `உங்கள் அமைப்பைக் காட்டும் ஒரு சிறந்த மாதிரி அறிக்கையைத் தொகுக்கவும்.`, `మీ సంస్థను ప్రదర్శించే అద్భుతమైన నమూనా నివేదికను సంకలనం చేయండి.`, `ನಿಮ್ಮ ಸಂಸ್ಥೆಯನ್ನು ಪ್ರದರ್ಶಿಸುವ ಪ್ರಾಚೀನ ಮಾದರಿ ವರದಿಯನ್ನು ಕಂಪೈಲ್ ಮಾಡಿ.`, `നിങ്ങളുടെ ഓർഗനൈസേഷൻ പ്രദർശിപ്പിക്കുന്ന ഒരു മികച്ച സാമ്പിൾ റിപ്പോർട്ട് സമാഹരിക്കുക.`));
            add(t(lang, `Answer common data management and communication questions.`, `सामान्य डेटा प्रबंधन और संचार प्रश्नों के उत्तर दें।`, `பொதுவான தரவு மேலாண்மை மற்றும் தொடர்பு கேள்விகளுக்கு பதிலளிக்கவும்.`, `సాధారణ డేటా నిర్వహణ మరియు కమ్యూనికేషన్ ప్రశ్నలకు సమాధానం ఇవ్వండి.`, `ಸಾಮಾನ್ಯ ಡೇಟಾ ನಿರ್ವಹಣೆ ಮತ್ತು ಸಂವಹನ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.`, `സാധാരണ ഡാറ്റ മാനേജ്‌മെന്റ്, കമ്മ്യൂണിക്കേഷൻ ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകുക.`));
            add(t(lang, `Step into the workplace feeling prepared and highly reliable.`, `तैयार और अत्यधिक विश्वसनीय महसूस करते हुए कार्यस्थल में कदम रखें।`, `தயாராகவும் மிகவும் நம்பகமானவராகவும் உணர்ந்து பணியிடத்தில் நுழையுங்கள்.`, `సిద్ధంగా మరియు అత్యంత నమ్మదగినదిగా భావించి కార్యాలయంలోకి అడుగుపెట్టండి.`, `ಸಿದ್ಧಪಡಿಸಿದ ಮತ್ತು ಹೆಚ್ಚು ವಿಶ್ವಾಸಾರ್ಹ ಭಾವನೆಯೊಂದಿಗೆ ಕೆಲಸದ ಸ್ಥಳಕ್ಕೆ ಹೆಜ್ಜೆ ಹಾಕಿ.`, `തയ്യാറാണെന്നും വളരെ വിശ്വസനീയമാണെന്നും തോന്നിക്കൊണ്ട് ജോലിസ്ഥലത്തേക്ക് കടക്കുക.`));
        } else if (roleKey === 'business_analyst') {
            add(t(lang, 'Setup Analysis Workflow', 'विश्लेषण वर्कफ़्लो सेटअप', 'பகுப்பாய்வு பணிச்செயல்முறை அமைப்பு', 'విశ్లేషణ వర్క్‌ఫ్లో సెటప్', 'ವಿಶ್ಲೇಷಣೆ ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'വിശകലന വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'Data Insight & Debugging', 'डेटा इनसाइट और Debugging', 'தரவு நுண்ணறிவு மற்றும் பிழை நீக்குதல்', 'డేటా ఇన్‌సైట్ & డీబగ్గింగ్', 'ಡೇಟಾ ಇನ್‌ಸೈಟ್ ಮತ್ತು ಡಿಬಗ್ಗಿಂಗ್', 'ഡാറ്റ ഇൻസൈറ്റും ഡീബഗിംഗും'));
            add(t(lang, 'Reporting Reliability', 'रिपोर्टिंग विश्वसनीयता', 'அறிக்கையிடல் நம்பகத்தன்மை', 'రిపోర్టింగ్ విశ్వసనీయత', 'ವರದಿ ಮಾಡುವಿಕೆ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'റിപ്പോർട്ടിംഗ് വിശ്വാസ്യത'));
            add(t(lang, 'Live Case Study Proof', 'लाइव केस स्टडी प्रमाण', 'நேரடி வழக்கு ஆய்வு ஆதாரம்', 'లైవ్ కేస్ స్టడీ సాక్ష్యం', 'ಲೈವ್ ಕೇಸ್ ಸ್ಟಡಿ ಸಾಬೀತು', 'ലൈവ് കേസ് സ്റ്റഡി തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into Analyst Role`, `विश्लेषक भूमिका में जाएं`, `பகுப்பாய்வாளர் பணிக்கு மாறவும்`, `విశ్లేషక పాత్రలోకి మారండి`, `ವಿಶ್ಲೇಷಕ ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `അനലിസ്റ്റ് റോളിലേക്ക് മാറുക`));

            add(t(lang, `Gather requirements and establish an organized documentation structure.`, `आवश्यकताएं इकट्ठा करें और एक व्यवस्थित प्रलेखन संरचना स्थापित करें।`, `தேவைகளைச் சேகரித்து ஒழுங்கமைக்கப்பட்ட ஆவண அமைப்பை நிறுவவும்.`, `అవసరాలను సేకరించండి మరియు వ్యవస్థీకృత డాక్యుమెంటేషన్ నిర్మాణాన్ని ఏర్పాటు చేయండి.`, `ಅಗತ್ಯತೆಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ ಮತ್ತು ಸಂಘಟಿತ ದಾಖಲಾತಿ ರಚನೆಯನ್ನು ಸ್ಥಾಪಿಸಿ.`, `ആവശ്യകതകൾ ശേഖരിക്കുകയും ഒരു സംഘടിത ഡോക്യുമെന്റേഷൻ ഘടന സ്ഥാപിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Complete your first process map or stakeholder summary.`, `अपना पहला प्रक्रिया मानचित्र या हितधारक सारांश पूरा करें।`, `உங்கள் முதல் செயல்முறை வரைபடம் அல்லது பங்குதாரர் சுருக்கத்தை முடிக்கவும்.`, `మీ మొదటి ప్రాసెస్ మ్యాప్ లేదా వాటాదారుల సారాంశాన్ని పూర్తి చేయండి.`, `ನಿಮ್ಮ ಮೊದಲ ಪ್ರಕ್ರಿಯೆ ನಕ್ಷೆ ಅಥವಾ ಪಾಲುದಾರರ ಸಾರಾಂಶವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.`, `നിങ്ങളുടെ ആദ്യ പ്രോസസ്സ് മാപ്പ് അല്ലെങ്കിൽ സ്റ്റേക്ക്ഹോൾഡർ സംഗ്രഹം പൂർത്തിയാക്കുക.`));
            add(t(lang, `Identify conflicting requirements and logically resolve business bottlenecks.`, `विरोधाभासी आवश्यकताओं की पहचान करें और तार्किक रूप से व्यावसायिक बाधाओं को हल करें।`, `முரண்பட்ட தேவைகளை அடையாளம் கண்டு, வணிக இடையூறுகளை தர்க்கரீதியாக தீர்க்கவும்.`, `పరస్పర విరుద్ధమైన అవసరాలను గుర్తించండి మరియు వ్యాపార అడ్డంకులను తార్కికంగా పరిష్కరించండి.`, `ಸಂಘರ್ಷದ ಅಗತ್ಯತೆಗಳನ್ನು ಗುರುತಿಸಿ ಮತ್ತು ವ್ಯವಹಾರದ ಅಡಚಣೆಗಳನ್ನು ತಾರ್ಕಿಕವಾಗಿ ಪರಿಹರಿಸಿ.`, `വൈരുദ്ധ്യമുള്ള ആവശ്യകതകൾ തിരിച്ചറിയുകയും ബിസിനസ്സ് തടസ്സങ്ങൾ യുക്തിസഹമായി പരിഹരിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Create dependable dashboards or sheets that update flawlessly.`, `भरोसेमंद डैशबोर्ड या शीट बनाएं जो निर्दोष रूप से अपडेट हों।`, `குறைபாடற்ற முறையில் புதுப்பிக்கும் நம்பகமான டாஷ்போர்டுகள் அல்லது தாள்களை உருவாக்கவும்.`, `దోషరహితంగా అప్‌డేట్ అయ్యే ఆధారపడదగిన డ్యాష్‌బోర్డ్‌లు లేదా షీట్‌లను సృష్టించండి.`, `ದೋಷರಹಿತವಾಗಿ ನವೀಕರಿಸುವ ವಿಶ್ವಾಸಾರ್ಹ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳು ಅಥವಾ ಶೀಟ್‌ಗಳನ್ನು ರಚಿಸಿ.`, `കുറ്റമറ്റ രീതിയിൽ അപ്‌ഡേറ്റ് ചെയ്യുന്ന വിശ്വസനീയമായ ഡാഷ്‌ബോർഡുകളോ ഷീറ്റുകളോ സൃഷ്‌ടിക്കുക.`));
            add(t(lang, `Present a comprehensive business case as a strong portfolio piece.`, `एक मजबूत पोर्टफोलियो टुकड़े के रूप में एक व्यापक व्यावसायिक मामला प्रस्तुत करें।`, `ஒரு வலுவான போர்ட்ஃபோலியோ பகுதியாக விரிவான வணிக வழக்கை வழங்கவும்.`, `బలమైన పోర్ట్‌ఫోలియో పీస్‌గా సమగ్ర వ్యాపార కేసును ప్రదర్శించండి.`, `ಸಮಗ್ರ ವ್ಯಾಪಾರ ಪ್ರಕರಣವನ್ನು ಬಲವಾದ ಪೋರ್ಟ್‌ಫೋಲಿಯೊ ತುಣುಕಾಗಿ ಪ್ರಸ್ತುತಪಡಿಸಿ.`, `സമഗ്രമായ ഒരു ബിസിനസ്സ് കേസ് ശക്തമായ ഒരു പോർട്ട്ഫോളിയോ പീസായി അവതരിപ്പിക്കുക.`));
            add(t(lang, `Practice answering scenario-based and stakeholder management questions.`, `परिदृश्य-आधारित और हितधारक प्रबंधन प्रश्नों के उत्तर देने का अभ्यास करें।`, `காட்சி சார்ந்த மற்றும் பங்குதாரர் மேலாண்மை கேள்விகளுக்கு பதிலளிக்க பயிற்சி செய்யவும்.`, `దృశ్యం ఆధారిత మరియు వాటాదారుల నిర్వహణ ప్రశ్నలకు సమాధానమివ్వడం ప్రాక్టీస్ చేయండి.`, `ಸನ್ನಿವೇಶ ಆಧಾರಿತ ಮತ್ತು ಪಾಲುದಾರರ ನಿರ್ವಹಣಾ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸುವುದನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.`, `സാഹചര്യാധിഷ്ഠിതവും പങ്കാളികളുടെ മാനേജ്മെന്റ് ചോദ്യങ്ങൾക്കും ഉത്തരം നൽകാൻ പരിശീലിക്കുക.`));
            add(t(lang, `Step into the analyst position with proven problem-solving abilities.`, `साबित समस्या-समाधान क्षमताओं के साथ विश्लेषक की स्थिति में कदम रखें।`, `நிரூபிக்கப்பட்ட சிக்கல் தீர்க்கும் திறன்களுடன் ஆய்வாளர் நிலைக்குச் செல்லவும்.`, `నిరూపితమైన సమస్య-పరిష్కార సామర్థ్యాలతో విశ్లేషకుల స్థానంలోకి అడుగుపెట్టండి.`, `ಸಾಬೀತಾದ ಸಮಸ್ಯೆ-ಪರಿಹರಿಸುವ ಸಾಮರ್ಥ್ಯಗಳೊಂದಿಗೆ ವಿಶ್ಲೇಷಕರ ಸ್ಥಾನಕ್ಕೆ ಹೆಜ್ಜೆ ಹಾಕಿ.`, `തെളിയിക്കപ്പെട്ട പ്രശ്നപരിഹാര കഴിവുകളോടെ അനലിസ്റ്റ് സ്ഥാനത്തേക്ക് കടക്കുക.`));
        } else if (roleKey === 'hr') {
            add(t(lang, 'Setup HR Workflow', 'HR वर्कफ़्लो सेटअप', 'HR பணிச்செயல்முறை அமைப்பு', 'HR వర్క్‌ఫ్లో సెటప్', 'HR ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'HR വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'Candidate Screening & Review', 'उम्मीदवार स्क्रीनिंग और समीक्षा', 'வேட்பாளர் திரையிடல் மற்றும் மதிப்பாய்வு', 'అభ్యర్థి స్క్రీనింగ్ & సమీక్ష', 'ಅಭ್ಯರ್ಥಿ ತಪಾಸಣೆ ಮತ್ತು ವಿಮರ್ಶೆ', 'ഉദ്യോഗാർത്ഥി സ്ക്രീനിംഗും അവലോകനവും'));
            add(t(lang, 'Process Reliability', 'प्रक्रिया विश्वसनीयता', 'செயல்முறை நம்பகத்தன்மை', 'ప్రాసెస్ విశ్వసనీయత', 'ಪ್ರಕ್ರಿಯೆ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'പ്രക്രിയ വിശ്വാസ്യത'));
            add(t(lang, 'Live Case Note Proof', 'लाइव केस नोट प्रमाण', 'நேரடி வழக்கு குறிப்பு ஆதாரம்', 'లైవ్ కేస్ నోట్ సాక్ష్యం', 'ಲೈವ್ ಕೇಸ್ ನೋಟ್ ಸಾಬೀತು', 'ലൈവ് കേസ് നോട്ട് തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into HR Role`, `HR भूमिका में जाएं`, `HR பணிக்கு மாறவும்`, `HR పాత్రలోకి మారండి`, `HR ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `HR റോളിലേക്ക് മാറുക`));

            add(t(lang, `Familiarize yourself with HR policies, portals, and onboarding documentation.`, `HR नीतियों, पोर्टलों और ऑनबोर्डिंग दस्तावेज़ों से परिचित हों।`, `HR கொள்கைகள், போர்ட்டல்கள் மற்றும் ஆன்போர்டிங் ஆவணங்களை அறிந்து கொள்ளுங்கள்.`, `HR విధానాలు, పోర్టల్‌లు మరియు ఆన్‌బోర్డింగ్ డాక్యుమెంటేషన్‌తో పరిచయం పెంచుకోండి.`, `HR ನೀತಿಗಳು, ಪೋರ್ಟಲ್‌ಗಳು ಮತ್ತು ಆನ್‌ಬೋರ್ಡಿಂಗ್ ದಸ್ತಾವೇಜನ್ನು ನೀವೇ ಪರಿಚಿತರಾಗಿ.`, `എച്ച്ആർ നയങ്ങൾ, പോർട്ടലുകൾ, ഓൺബോർഡിംഗ് ഡോക്യുമെന്റേഷൻ എന്നിവയുമായി പരിചയപ്പെടുക.`));
            add(t(lang, `Conduct your first mock screening or format a formal job description.`, `अपनी पहली मॉक स्क्रीनिंग आयोजित करें या औपचारिक नौकरी विवरण प्रारूपित करें।`, `உங்கள் முதல் மாதிரி திரையிடலை நடத்தவும் அல்லது முறையான வேலை விளக்கத்தை வடிவமைக்கவும்.`, `మీ మొదటి మాక్ స్క్రీనింగ్ నిర్వహించండి లేదా అధికారిక ఉద్యోగ వివరణను ఫార్మాట్ చేయండి.`, `ನಿಮ್ಮ ಮೊದಲ ಅಣಕು ತಪಾಸಣೆಯನ್ನು ನಡೆಸಿ ಅಥವಾ ಔಪಚಾರಿಕ ಉದ್ಯೋಗ ವಿವರಣೆಯನ್ನು ಫಾರ್ಮ್ಯಾಟ್ ಮಾಡಿ.`, `നിങ്ങളുടെ ആദ്യത്തെ മോക്ക് സ്ക്രീനിംഗ് നടത്തുക അല്ലെങ്കിൽ ഔദ്യോഗിക ജോലി വിവരണം ഫോർമാറ്റ് ചെയ്യുക.`));
            add(t(lang, `Assess candidate responses fairly and resolve scheduling conflicts.`, `उम्मीदवारों की प्रतिक्रियाओं का निष्पक्ष मूल्यांकन करें और शेड्यूलिंग विवादों को सुलझाएं।`, `வேட்பாளர் பதில்களை நியாயமாக மதிப்பீடு செய்து திட்டமிடல் முரண்பாடுகளைத் தீர்க்கவும்.`, `అభ్యర్థి ప్రతిస్పందనలను న్యాయంగా అంచనా వేయండి మరియు షెడ్యూలింగ్ వైరుధ్యాలను పరిష్కరించండి.`, `ಅಭ್ಯರ್ಥಿಯ ಪ್ರತಿಕ್ರಿಯೆಗಳನ್ನು ನ್ಯಾಯಯುತವಾಗಿ ನಿರ್ಣಯಿಸಿ ಮತ್ತು ವೇಳಾಪಟ್ಟಿಯ ಸಂಘರ್ಷಗಳನ್ನು ಪರಿಹರಿಸಿ.`, `ഉദ്യോഗാർത്ഥികളുടെ പ്രതികരണങ്ങൾ ന്യായമായി വിലയിരുത്തുകയും ഷെഡ്യൂളിംഗ് പൊരുത്തക്കേടുകൾ പരിഹരിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Ensure uniform compliance and smooth communication across all touchpoints.`, `सभी टचप्वाइंट पर समान अनुपालन और सुचारू संचार सुनिश्चित करें।`, `அனைத்து டச்பாயிண்ட்களிலும் ஒரே மாதிரியான இணக்கம் மற்றும் சீரான தொடர்பை உறுதி செய்யவும்.`, `అన్ని టచ్‌పాయింట్‌లలో ఏకరీతి సమ్మతి మరియు మృదువైన కమ్యూనికేషన్‌ను నిర్ధారించుకోండి.`, `ಎಲ್ಲಾ ಟಚ್‌ಪಾಯಿಂಟ್‌ಗಳಲ್ಲಿ ಏಕರೂಪದ ಅನುಸರಣೆ ಮತ್ತು ಸುಗಮ ಸಂವಹನವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.`, `എല്ലാ ടച്ച് പോയിന്റുകളിലും ഒരേപോലെയുള്ള പാലനവും സുഗമമായ ആശയവിനിമയവും ഉറപ്പാക്കുക.`));
            add(t(lang, `Document a clear HR scenario resolution as proof of your people skills.`, `अपने लोगों के कौशल के प्रमाण के रूप में एक स्पष्ट HR परिदृश्य समाधान का दस्तावेजीकरण करें।`, `உங்கள் மக்கள் திறன்களின் சான்றாக ஒரு தெளிவான HR காட்சித் தீர்வை ஆவணப்படுத்தவும்.`, `మీ వ్యక్తుల నైపుణ్యాలకు రుజువుగా స్పష్టమైన HR దృశ్య పరిష్కారాన్ని డాక్యుమెంట్ చేయండి.`, `ನಿಮ್ಮ ಜನರ ಕೌಶಲ್ಯಗಳ ಪುರಾವೆಯಾಗಿ ಸ್ಪಷ್ಟವಾದ HR ಸನ್ನಿವೇಶದ ನಿರ್ಣಯವನ್ನು ದಾಖಲಿಸಿ.`, `നിങ്ങളുടെ ആളുകളുടെ കഴിവുകളുടെ തെളിവായി വ്യക്തമായ HR സാഹചര്യ പരിഹാരം രേഖപ്പെടുത്തുക.`));
            add(t(lang, `Rehearse empathy, compliance, and behavioral interview responses.`, `सहानुभूति, अनुपालन और व्यवहारिक साक्षात्कार प्रतिक्रियाओं का पूर्वाभ्यास करें।`, `பச்சாத்தாபம், இணக்கம் மற்றும் நடத்தை நேர்காணல் பதில்களை ஒத்திகை பார்க்கவும்.`, `సానుభూతి, సమ్మతి మరియు ప్రవర్తనా ఇంటర్వ్యూ ప్రతిస్పందనలను రిహార్సల్ చేయండి.`, `ಸಹಾನುಭೂತಿ, ಅನುಸರಣೆ ಮತ್ತು ವರ್ತನೆಯ ಸಂದರ್ಶನದ ಪ್ರತಿಕ್ರಿಯೆಗಳನ್ನು ಪೂರ್ವಾಭ್ಯಾಸ ಮಾಡಿ.`, `സഹാനുഭൂതി, പാലിക്കൽ, ബിഹേവിയറൽ ഇന്റർവ്യൂ പ്രതികരണങ്ങൾ എന്നിവ റിഹേഴ്സൽ ചെയ്യുക.`));
            add(t(lang, `Start your HR career prepared to handle administration and culture effectively.`, `प्रशासन और संस्कृति को प्रभावी ढंग से संभालने के लिए तैयार होकर अपना HR करियर शुरू करें।`, `நிர்வாகம் மற்றும் கலாச்சாரத்தை திறம்பட கையாளத் தயாராக உங்கள் HR வாழ்க்கையைத் தொடங்குங்கள்.`, `పరిపాలన మరియు సంస్కృతిని సమర్థవంతంగా నిర్వహించడానికి సిద్ధంగా ఉన్న మీ HR కెరీర్‌ను ప్రారంభించండి.`, `ಆಡಳಿತ ಮತ್ತು ಸಂಸ್ಕೃತಿಯನ್ನು ಪರಿಣಾಮಕಾರಿಯಾಗಿ ನಿಭಾಯಿಸಲು ಸಿದ್ಧರಾಗಿರುವ ನಿಮ್ಮ ಮಾನವ ಸಂಪನ್ಮೂಲ ವೃತ್ತಿಯನ್ನು ಪ್ರಾರಂಭಿಸಿ.`, `ഭരണവും സംസ്കാരവും ഫലപ്രദമായി കൈകാര്യം ചെയ്യാൻ തയ്യാറായ നിങ്ങളുടെ എച്ച്ആർ കരിയർ ആരംഭിക്കുക.`));
        } else {
            add(t(lang, 'Setup Workflow', 'वर्कफ़्लो सेटअप', 'பணிச்செயல்முறை அமைப்பு', 'వర్క్‌ఫ్లో సెటప్', 'ವರ್ಕ್‌ಫ್ಲೋ ಸೆಟಪ್', 'വർക്ക്‌ഫ്ലോ സജ്ജീകരണം'));
            add(t(lang, 'Execute Standard Tasks', 'मानक कार्य निष्पादित करें', 'வழக்கமான பணிகளைச் செயல்படுத்தவும்', 'ప్రామాణిక పనులను అమలు చేయండి', 'ಪ್ರಮಾಣಿತ ಕಾರ್ಯಗಳನ್ನು ನಿರ್ವಹಿಸಿ', 'സ്റ്റാൻഡേർഡ് ജോലികൾ ചെയ്യുക'));
            add(t(lang, 'Testing & Debugging', 'परीक्षण और Debugging', 'சோதனை மற்றும் பிழை நீக்குதல்', 'టెస్టింగ్ & డీబగ్గింగ్', 'ಪರೀಕ್ಷೆ ಮತ್ತು ಡಿಬಗ್ಗಿಂಗ್', 'ടെസ്റ്റിംഗ് & ഡീബഗിംഗ്'));
            add(t(lang, 'Process Reliability', 'प्रक्रिया विश्वसनीयता', 'செயல்முறை நம்பகத்தன்மை', 'ప్రాసెస్ విశ్వసనీయత', 'ಪ್ರಕ್ರಿಯೆ ವಿಶ್ವಾಸಾರ್ಹತೆ', 'പ്രക്രിയ വിശ്വാസ്യത'));
            add(t(lang, 'Live Portfolio Proof', 'लाइव पोर्टफोलियो प्रमाण', 'நேரடி போர்ட்ஃபோலியோ ஆதாரம்', 'లైవ్ పోర్ట్‌ఫోలియో సాక్ష్యం', 'ಲೈವ್ ಪೋರ್ಟ್ಫೋಲಿಯೊ ಸಾಬೀತು', 'ലൈവ് പോർട്ട്ഫോളിയോ തെളിവ്'));
            add(t(lang, 'Interview Practice', 'इंटरव्यू अभ्यास', 'நேர்காணல் பயிற்சி', 'ఇంటర్వ్యూ సాధన', 'ಸಂದರ್ಶನ ಅಭ್ಯಾಸ', 'ഇന്റർവ്യൂ അഭ്യാസം'));
            add(t(lang, `Move Into ${targetRole}`, `${targetRole} में जाएं`, `${targetRole} பணிக்கு மாறவும்`, `${targetRole} పాత్రలోకి మారండి`, `${targetRole} ಪಾತ್ರಕ್ಕೆ ತೆರಳಿ`, `${targetRole} റോളിലേക്ക് മാറുക`));

            add(t(lang, `Establish your core toolset and organize your daily work environment.`, `अपना मुख्य टूलसेट स्थापित करें और अपने दैनिक कार्य वातावरण को व्यवस्थित करें।`, `உங்கள் முக்கிய கருவித்தொகுப்பை நிறுவி உங்கள் தினசரி வேலைச் சூழலை ஒழுங்கமைக்கவும்.`, `మీ కోర్ టూల్‌సెట్‌ను ఏర్పాటు చేయండి మరియు మీ రోజువారీ పని వాతావరణాన్ని నిర్వహించండి.`, `ನಿಮ್ಮ ಕೋರ್ ಟೂಲ್‌ಸೆಟ್ ಅನ್ನು ಸ್ಥಾಪಿಸಿ ಮತ್ತು ನಿಮ್ಮ ದೈನಂದಿನ ಕೆಲಸದ ವಾತಾವರಣವನ್ನು ಆಯೋಜಿಸಿ.`, `നിങ്ങളുടെ കോർ ടൂൾസെറ്റ് സ്ഥാപിക്കുകയും നിങ്ങളുടെ ദൈനംദിന തൊഴിൽ അന്തരീക്ഷം സംഘടിപ്പിക്കുകയും ചെയ്യുക.`));
            add(t(lang, `Successfully complete a straightforward task from start to finish.`, `शुरू से अंत तक एक सीधा कार्य सफलतापूर्वक पूरा करें।`, `ஒரு நேரடியான பணியை ஆரம்பம் முதல் இறுதி வரை வெற்றிகரமாக முடிக்கவும்.`, `సూటిగా పనిని మొదటి నుండి చివరి వరకు విజయవంతంగా పూర్తి చేయండి.`, `ನೇರವಾದ ಕಾರ್ಯವನ್ನು ಪ್ರಾರಂಭದಿಂದ ಅಂತ್ಯದವರೆಗೆ ಯಶಸ್ವಿಯಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ.`, `നേരിട്ടുള്ള ഒരു ടാസ്ക് തുടക്കം മുതൽ ഒടുക്കം വരെ വിജയകരമായി പൂർത്തിയാക്കുക.`));
            add(t(lang, `Learn to find mistakes, debug errors, and fix issues independently.`, `गलतियां खोजना, त्रुटियों को डीबग करना और समस्याओं को स्वतंत्र रूप से ठीक करना सीखें।`, `தவறுகளைக் கண்டறியவும், பிழைகளை நீக்கவும், சிக்கல்களைச் சுயாதீனமாகவும் சரிசெய்யவும் கற்றுக்கொள்ளுங்கள்.`, `తప్పులను కనుగొనడం, లోపాలను డీబగ్ చేయడం మరియు సమస్యలను స్వతంత్రంగా పరిష్కరించడం నేర్చుకోండి.`, `ತಪ್ಪುಗಳನ್ನು ಹುಡುಕಲು, ದೋಷಗಳನ್ನು ಡೀಬಗ್ ಮಾಡಲು ಮತ್ತು ಸಮಸ್ಯೆಗಳನ್ನು ಸ್ವತಂತ್ರವಾಗಿ ಸರಿಪಡಿಸಲು ಕಲಿಯಿರಿ.`, `തെറ്റുകൾ കണ്ടെത്താനും പിശകുകൾ ഡീബഗ് ചെയ്യാനും പ്രശ്നങ്ങൾ സ്വതന്ത്രമായി പരിഹരിക്കാനും പഠിക്കുക.`));
            add(t(lang, `Ensure your output is consistently high-quality and repeatable.`, `सुनिश्चित करें कि आपका आउटपुट लगातार उच्च-गुणवत्ता वाला और दोहराने योग्य है।`, `உங்கள் வெளியீடு தொடர்ந்து உயர்தரமானது மற்றும் மீண்டும் மீண்டும் செய்யக்கூடியது என்பதை உறுதிப்படுத்தவும்.`, `మీ అవుట్‌పుట్ స్థిరంగా అధిక-నాణ్యతతో మరియు పునరావృతమయ్యేలా చూసుకోండి.`, `ನಿಮ್ಮ ಔಟ್‌ಪುಟ್ ಸತತವಾಗಿ ಉತ್ತಮ ಗುಣಮಟ್ಟದ್ದಾಗಿದೆ ಮತ್ತು ಪುನರಾವರ್ತಿತವಾಗಿದೆ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.`, `നിങ്ങളുടെ ഔട്ട്‌പുട്ട് സ്ഥിരമായി ഉയർന്ന നിലവാരമുള്ളതും ആവർത്തിക്കാവുന്നതുമാണെന്ന് ഉറപ്പാക്കുക.`));
            add(t(lang, `Finalize a sample project that strongly proves your readiness.`, `एक नमूना परियोजना को अंतिम रूप दें जो आपकी तैयारी को दृढ़ता से साबित करती है।`, `உங்கள் தயார்நிலையை வலுவாக நிரூபிக்கும் ஒரு மாதிரி திட்டத்தை இறுதி செய்யவும்.`, `మీ సంసిద్ధతను బలంగా నిరూపించే నమూనా ప్రాజెక్ట్‌ను ఖరారు చేయండి.`, `ನಿಮ್ಮ ಸಿದ್ಧತೆಯನ್ನು ಬಲವಾಗಿ ಸಾಬೀತುಪಡಿಸುವ ಮಾದರಿ ಯೋಜನೆಯನ್ನು ಅಂತಿಮಗೊಳಿಸಿ.`, `നിങ്ങളുടെ സന്നദ്ധത ശക്തമായി തെളിയിക്കുന്ന ഒരു മാതൃകാ പദ്ധതി അന്തിമമാക്കുക.`));
            add(t(lang, `Rehearse common questions to build confidence in speaking about your skills.`, `अपने कौशल के बारे में बात करने में आत्मविश्वास जगाने के लिए सामान्य प्रश्नों का अभ्यास करें।`, `உங்கள் திறன்களைப் பற்றி பேசுவதில் நம்பிக்கையை வளர்க்க பொதுவான கேள்விகளை ஒத்திகை பார்க்கவும்.`, `మీ నైపుణ్యాల గురించి మాట్లాడటంలో నమ్మకాన్ని పెంపొందించడానికి సాధారణ ప్రశ్నలను రిహార్సల్ చేయండి.`, `ನಿಮ್ಮ ಕೌಶಲ್ಯಗಳ ಬಗ್ಗೆ ಮಾತನಾಡುವ ವಿಶ್ವಾಸವನ್ನು ಬೆಳೆಸಲು ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳನ್ನು ಪೂರ್ವಾಭ್ಯಾಸ ಮಾಡಿ.`, `നിങ്ങളുടെ കഴിവുകളെക്കുറിച്ച് സംസാരിക്കുന്നതിൽ ആത്മവിശ്വാസം വളർത്തുന്നതിന് സാധാരണ ചോദ്യങ്ങൾ റിഹേഴ്സൽ ചെയ്യുക.`));
            add(t(lang, `Complete your transition and confidently apply for ${targetRole} positions.`, `अपना संक्रमण पूरा करें और ${targetRole} पदों के लिए आत्मविश्वास से आवेदन करें।`, `உங்கள் மாற்றத்தை முடித்து, ${targetRole} பதவிகளுக்கு நம்பிக்கையுடன் விண்ணப்பிக்கவும்.`, `మీ పరివర్తనను పూర్తి చేయండి మరియు ${targetRole} స్థానాలకు నమ్మకంగా దరఖాస్తు చేసుకోండి.`, `ನಿಮ್ಮ ಪರಿವರ್ತನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ಮತ್ತು ${targetRole} ಸ್ಥಾನಗಳಿಗೆ ವಿಶ್ವಾಸದಿಂದ ಅನ್ವಯಿಸಿ.`, `നിങ്ങളുടെ മാറ്റം പൂർത്തിയാക്കി ${targetRole} സ്ഥാനങ്ങളിലേക്ക് ആത്മവിശ്വാസത്തോടെ അപേക്ഷിക്കുക.`));
        }

        for (let i = 0; i < 7; i++) {
            items.push({
                title: currentTitles[i] || `Milestone ${i+1}`,
                unlock: currentUnlocks[i] || `Complete milestone ${i+1} to progress.`
            });
        }
        return items;
    }


    function validateSchema(data) {
        if (!data || !Array.isArray(data.milestones) || data.milestones.length !== 7) return false;
        const expectedBlurs = [0, 0, 1, 2, 3, 3, 3];
        const codes = new Set();

        for (let i = 0; i < 7; i++) {
            const m = data.milestones[i];
            if (!m || m.code !== `M0${i + 1}`) return false;
            if (m.blur_level !== expectedBlurs[i]) return false;
            if (!m.title || !m.salary_tier || !m.unlock_statement) return false;
            if (typeof m.title !== 'string' || typeof m.salary_tier !== 'string' || typeof m.unlock_statement !== 'string') return false;
            if (m.title.trim() === '' || m.unlock_statement.trim() === '') return false;
            if (!Number.isInteger(m.scenario_count) || !Number.isInteger(m.assessment_count) || !Number.isInteger(m.mock_interview_count)) return false;
            if (m.scenario_count < 0 || m.assessment_count < 0 || m.mock_interview_count < 0) return false;
            codes.add(m.code);
        }
        return codes.size === 7;
    }

    function repairRoadmap(data, icpType) {
        const fallbackSalaries = getSalaryTiers('generic', icpType);
        const fixed = { milestones: [] };
        const blurLevels = [0, 0, 1, 2, 3, 3, 3];

        for (let i = 0; i < 7; i++) {
            const m = data && data.milestones && data.milestones[i] ? data.milestones[i] : {};
            fixed.milestones.push({
                code: `M0${i + 1}`,
                title: typeof m.title === 'string' && m.title.trim() ? m.title : `Milestone ${i + 1}`,
                salary_tier: typeof m.salary_tier === 'string' && m.salary_tier.trim() ? m.salary_tier : fallbackSalaries[i],
                unlock_statement: typeof m.unlock_statement === 'string' && m.unlock_statement.trim() ? m.unlock_statement : `Complete step ${i + 1} to keep progressing toward your goal.`,
                blur_level: blurLevels[i],
                scenario_count: Number.isInteger(m.scenario_count) ? m.scenario_count : (i < 2 ? 1 : i < 5 ? 2 : 3),
                assessment_count: Number.isInteger(m.assessment_count) ? m.assessment_count : (i < 5 ? 1 : 2),
                mock_interview_count: Number.isInteger(m.mock_interview_count) ? m.mock_interview_count : (i < 4 ? 0 : 1)
            });
        }
        return fixed;
    }

    function createFallbackRoadmap() {
        const salaries = getSalaryTiers('generic', 'low_wage');
        return {
            milestones: [
                { code: 'M01', title: 'Build a practical foundation', salary_tier: salaries[0], unlock_statement: 'Establish a steady base of skills and confidence.', blur_level: 0, scenario_count: 1, assessment_count: 1, mock_interview_count: 0 },
                { code: 'M02', title: 'Deliver your first work sample', salary_tier: salaries[1], unlock_statement: 'Complete a simple project that demonstrates reliability.', blur_level: 0, scenario_count: 2, assessment_count: 1, mock_interview_count: 0 },
                { code: 'M03', title: 'Gain tool confidence', salary_tier: salaries[2], unlock_statement: 'Use practical tools with more ease and fewer doubts.', blur_level: 1, scenario_count: 3, assessment_count: 1, mock_interview_count: 0 },
                { code: 'M04', title: 'Solve a real workflow challenge', salary_tier: salaries[3], unlock_statement: 'Apply your skills to a real process and reduce friction.', blur_level: 2, scenario_count: 3, assessment_count: 2, mock_interview_count: 1 },
                { code: 'M05', title: 'Create portfolio proof', salary_tier: salaries[4], unlock_statement: 'Document your work clearly for hiring review.', blur_level: 3, scenario_count: 4, assessment_count: 2, mock_interview_count: 1 },
                { code: 'M06', title: 'Prepare for interviews', salary_tier: salaries[5], unlock_statement: 'Practice answers for key role questions.', blur_level: 3, scenario_count: 4, assessment_count: 2, mock_interview_count: 2 },
                { code: 'M07', title: 'Move into the new role', salary_tier: salaries[6], unlock_statement: 'Finalize the transition with confidence and a clear plan.', blur_level: 3, scenario_count: 5, assessment_count: 3, mock_interview_count: 3 }
            ]
        };
    }

    function determineRoleKey(targetRole) {
        return detectTargetRole(targetRole);
    }

    function buildExplanationLines(context, targetKey) {
        return [
            t(context.language, 'Current role shaped the start of this path so the transition feels realistic.', 'वर्तमान भूमिका ने इस रास्ते की शुरुआत को वास्तविकता से भरा बनाया।', 'தற்போதைய பங்கானது இந்த பாதையின் துவக்கத்தை நிஜமாக உணர வைக்கிறது.', 'ప్రస్తుత పాత్ర ఈ మార్గాన్ని నిజమైనదిగా అనుభవించే విధంగా రూపొందించింది.', 'ಪ್ರಸ್ತುತ ಪಾತ್ರ ಈ ಮಾರ್ಗದ ಆರಂಭವನ್ನು ವಾಸ್ತವಿಕಗೊಳಿಸಿತು.', 'നിലവിലെ സ്ഥാനം ഈ പാതയുടെ തുടക്കത്തെ യാഥാർഥ്യമായി അനുഭവപ്പെടുന്ന രീതിയിലാക്കി.'),
            t(context.language, 'Target role determined the key milestones and tools needed for this roadmap.', 'लक्ष्य भूमिका ने इस रोडमैप के मुख्य मील के पत्थरों और टूल्स को निर्धारित किया।', 'இலக்கு பங்கு இந்த வடிவமைப்புக்கான முக்கிய மைல்கற்களையும் கருவிகளையும் நிர்ணயித்தது.', 'లక్ష్య పాత్ర ఈ రోడ్‌మ్యాప్‌కు కీలక మైలురాళ్ళను మరియు టూల్స్‌ని నిర్ణయించింది.', 'ಲಕ್ಷ್ಯ ಪಾತ್ರ ಈ ರೋಡ್‌ಮ್ಯಾಪ್‌ಗೆ ಮುಖ್ಯ ಮೈಲುಗಲ್ಲುಗಳನ್ನು ಮತ್ತು ಸಾಧನಗಳನ್ನ ನಿರ್ಧರಿಸಿತು.', 'ലക്ഷ്യ സ്ഥാനം ഈ റോഡ്‌മാപ്പ് ആവശ്യമായ പ്രധാന മൈൽസ്റ്റോണുകളും ടൂളുകളും നിശ്ചയിച്ചു.'),
            context.urgency === 9 ? t(context.language, 'It is tuned for job-readiness with practical milestones.', 'यह नौकरी-तैयारी के लिए व्यावहारिक मील के पत्थरों के साथ ट्यून किया गया है।', 'இது வேலைத் தயாரிப்பிற்காக நடைமுறை மைல்கற்களுடன் துலக்கப்பட்டுள்ளது.', 'ఇది ప్రాక్టికల్ మైలురాళ్ళతో ఉద్యోగ సిద్ధత కోసం ట్యూన్ చేయబడింది.', 'ಇದು ಪ್ರಾಯೋಗಿಕ ಮೈಲುಗಲ್ಲುಗಳೊಂದಿಗೆ ಉದ್ಯೋಗ ಸಿದ್ಧತೆಗೆ ಸರಿಹೊಂದಿಸಲಾಗಿದೆ.', 'ഇത് പ്രായോഗിക മൈൽസ്റ്റോണുകളോട് ജോബ് റെഡിനസ്‌ക്ക് ട്യൂൺ ചെയ്തിരിക്കുന്നു.') : t(context.language, 'It balances steady learning with practical progress.', 'यह स्थिर सीखने और व्यावहारिक प्रगति को संतुलित करता है।', 'இது நிலையான கற்றலும் நடைமுறை முன்னேற்றமும் சமநிலையாக்கும்.', 'ఇది స్థిరమైన నేర్చుకోవడం మరియు ప్రాక్టికల్ పురోగతిని సమతుల్యంగా ఉంచుతుంది.', 'ಇದು ಸ್ಥಿರವಾದ ಕಲಿಕೆ ಮತ್ತು ಪ್ರಾಯೋಗಿಕ ಪ್ರಗತಿಯನ್ನು ಸಮತೋಲಗೊಳಿಸುತ್ತದೆ.', 'ഇത് സ്ഥിരതയുള്ള പഠനത്തെയും പ്രായോഗിക പുരോഗതിയേയും സമനിലപ്പെടുത്തി.'),
            t(context.language, 'Existing skills were reused to accelerate early progress without losing clarity.', 'मौजूदा कौशलों का उपयोग शुरुआती प्रगति को तेज़ करने के लिए किया गया।', 'நிலையான திறன்கள் தெளிவை இழக்காமல் ஆரம்ப முன்னேற்றத்தை வேகப்படுத்த பயன்பட்டன.', 'ఉన్నత నైపుణ్యాలను స్పష్టత కోల్పోకుండా మొదటి ప్రగతిని వేగపరచడానికి పునర్వినియోగం చేసారు.', 'ಅಲಭ್ಯವಿರುವ ಕೌಶಲ್ಯಗಳನ್ನು ಕ್ಲಿಯರ್ ಆಗಿ ಉಳಿಸಿಕೊಂಡು ಆರಂಭಿಕ ಪ್ರಗತಿಯನ್ನು ವೇಗಗೊಳಿಸಲಾಯಿತು.', 'ഇനിSkills വീണ്ടും ഉപയോഗിച്ചു, ആരംഭ ഊര്‍ജ്ജത്വം കൂടുതലാക്കി.'),
            t(context.language, 'Unlock statements were shaped to remove blockers and keep every milestone connected.', 'अनलॉक बयान अवरोधों को हटाने और हर मील के पत्थर को जोड़े रखने के लिए बनाए गए।', 'அன்லாக் அறிக்கைகள் தடைகளை அகற்றி ஒவ்வொரு மைல்கல்லையும் இணைக்கும் வகையில் உருவாக்கப்பட்டன.', 'అన్‌లాక్ స్టేట్‌మెంట్లు అడ్డుకలను తొలగించి ప్రతి మైలురాళ్లను అనుసంధానంగా ఉంచేందుకు రూపొందించబడ్డాయి.', 'ಅನ್ಲಾಕ್ ಹೇಳಿಕೆಗಳು ತಡೆಗಳನ್ನು ತೆಗೆದುಹಾಕಲು ಮತ್ತು ಪ್ರತಿ ಮೈಲುಗಲ್ಲನ್ನು ಸಂಪರ್ಕದಲ್ಲಿಡಲು ವಿನ್ಯಾಸಗೊಳ್ಳಿವೆ.', 'ಅൺലോക്ക് പ്രസ്താവനകൾ തടസ്സങ്ങൾ നീക്കം ചെയ്ത് ഓരോ മൈൽസ്റ്റോണും ബന്ധിപ്പിക്കാനുള്ള വിധത്തിലാണ് രൂപകൽപ്പന ചെയ്തിരിക്കുന്നത്.')
        ];
    }

    function generateGroundedRoadmap(context) {
        const targetKey = determineRoleKey(context.targetRole);
        const salaries = getSalaryTiers(targetKey, context.icpType);
        const tool1 = context.skills.split(',').map(s => s.trim()).filter(Boolean)[0] || (context.icpType === 'high_wage' ? 'Core Industry Tools' : 'Computer Basics');
        const templates = getRoleTemplates(targetKey, context.currentRole, context.targetRole, tool1, context.language);
        if (templates.length !== 7) {
            return createFallbackRoadmap();
        }
        const blurLevels = [0, 0, 1, 2, 3, 3, 3];
        const milestones = [];
        for (let i = 0; i < 7; i++) {
            const scenarios = i < 2 ? Math.floor(Math.random() * 2) + 1 : i < 5 ? Math.floor(Math.random() * 3) + 2 : Math.floor(Math.random() * 3) + 3;
            const assessments = i < 2 ? 1 : i < 5 ? Math.floor(Math.random() * 2) + 1 : Math.floor(Math.random() * 2) + 2;
            const mocks = i < 4 ? (i < 2 ? 0 : Math.floor(Math.random() * 2)) : Math.floor(Math.random() * 3) + 1;
            milestones.push({
                code: `M0${i + 1}`,
                title: templates[i].title,
                salary_tier: salaries[i],
                unlock_statement: templates[i].unlock,
                blur_level: blurLevels[i],
                scenario_count: scenarios,
                assessment_count: assessments,
                mock_interview_count: mocks
            });
        }
        renderExplanation(buildExplanationLines(context, targetKey));
        return { milestones };
    }

    function renderTimeline(data) {
        timelineContainer.innerHTML = '';
        data.milestones.forEach(m => {
            const html = `
                <div class="milestone blur-${m.blur_level}">
                    <div class="milestone-marker">${m.code}</div>
                    <div class="milestone-content">
                        <div class="milestone-header">
                            <h3 class="milestone-title">${m.title}</h3>
                            <span class="milestone-salary">${m.salary_tier}</span>
                        </div>
                        <p class="milestone-unlock">${m.unlock_statement}</p>
                        <div class="milestone-metrics">
                            <div class="metric-badge">
                                <span>${m.scenario_count}</span> Scenarios
                            </div>
                            <div class="metric-badge">
                                <span>${m.assessment_count}</span> Assessments
                            </div>
                            <div class="metric-badge">
                                <span>${m.mock_interview_count}</span> Mocks
                            </div>
                            <div class="metric-badge" style="margin-left: auto; border: none;">
                                Blur: <span>${m.blur_level}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            timelineContainer.insertAdjacentHTML('beforeend', html);
        });
    }

    function renderJson(data) {
        jsonOutput.textContent = JSON.stringify(data, null, 2);
    }

    function renderExplanation(lines) {
        if (!Array.isArray(lines) || lines.length === 0) {
            explanationPanel.classList.add('hidden');
            return;
        }
        explanationList.innerHTML = lines.map(line => `<li>${line}</li>`).join('');
        explanationPanel.classList.remove('hidden');
    }

    function runInternalTests() {
        const expectedBlurs = [0, 0, 1, 2, 3, 3, 3];
        const cases = [
            { name: 'CS Student → Software Engineer', ctx: { icpType: 'high_wage', currentRole: 'Final Year CS Student', targetRole: 'Software Engineer', urgency: 9, skills: 'Python, GitHub', language: 'en', vision: '' } },
            { name: 'Manual QA → Automation Engineer', ctx: { icpType: 'high_wage', currentRole: 'Manual QA Tester', targetRole: 'Automation Engineer', urgency: 9, skills: 'Jira, Postman', language: 'en', vision: '' } },
            { name: 'Customer Support → Business Analyst', ctx: { icpType: 'high_wage', currentRole: 'Customer Support Executive', targetRole: 'Business Analyst', urgency: 6, skills: 'Excel, Communication', language: 'ta', vision: '' } },
            { name: 'Delivery Partner → Data Entry Executive', ctx: { icpType: 'low_wage', currentRole: 'Delivery Partner', targetRole: 'Data Entry Executive', urgency: 3, skills: 'Typing, Excel', language: 'hi', vision: '' } },
            { name: 'BCom Graduate → HR Executive', ctx: { icpType: 'low_wage', currentRole: 'BCom Graduate', targetRole: 'HR Executive', urgency: 6, skills: 'MS Word, Email', language: 'te', vision: '' } },
            { name: 'Low Wage Data Entry', ctx: { icpType: 'low_wage', currentRole: 'Retail Associate', targetRole: 'Data Entry Executive', urgency: 6, skills: 'Typing', language: 'kn', vision: '' } },
            { name: 'Low Wage HR', ctx: { icpType: 'low_wage', currentRole: 'Office Assistant', targetRole: 'HR Executive', urgency: 3, skills: 'Communication', language: 'ml', vision: '' } },
            { name: 'Low Wage Admin', ctx: { icpType: 'low_wage', currentRole: 'Driver', targetRole: 'Office Admin', urgency: 9, skills: 'Basic Computer', language: 'en', vision: '' } },
            { name: 'Low Wage Support', ctx: { icpType: 'low_wage', currentRole: 'Call Center Rep', targetRole: 'Business Analyst', urgency: 6, skills: 'Customer Service', language: 'hi', vision: '' } },
            { name: 'Low Wage QA', ctx: { icpType: 'low_wage', currentRole: 'Manual Tester', targetRole: 'Automation Engineer', urgency: 9, skills: 'Jira', language: 'ta', vision: '' } }
        ];

        return cases.map(testCase => {
            const data = generateGroundedRoadmap(testCase.ctx);
            const schema = validateSchema(data);
            const blurOk = data.milestones.every((m, idx) => m.blur_level === expectedBlurs[idx]);
            const uniqueUnlocks = new Set(data.milestones.map(m => m.unlock_statement)).size === 7;
            const salaryReal = validateSalaryRealism(data, testCase.ctx.icpType);
            const roleMatch = validateRoleMatch(testCase.ctx.targetRole, data);
            return {
                name: testCase.name,
                pass: schema && blurOk && uniqueUnlocks && salaryReal && roleMatch,
                details: { schema, blurOk, uniqueUnlocks, salaryReal, roleMatch }
            };
        });
    }

    function validateSalaryRealism(data, icpType) {
        const parseSalary = salary => {
            const match = /([0-9]+(?:\.[0-9]+)?)-([0-9]+(?:\.[0-9]+)?)/.exec(salary);
            if (!match) return null;
            return [parseFloat(match[1]), parseFloat(match[2])];
        };
        let prevLow = 0;
        for (const milestone of data.milestones) {
            const range = parseSalary(milestone.salary_tier);
            if (!range) return false;
            const [low, high] = range;
            if (low <= 0 || high <= 0 || high < low) return false;
            if (prevLow && low < prevLow) return false;
            if (high - low > 4) return false;
            if (prevLow && low - prevLow > 2.5) return false;
            prevLow = low;
        }
        return true;
    }

    function validateRoleMatch(targetRole, data) {
        const text = data.milestones.map(m => `${m.title} ${m.unlock_statement}`).join(' ').toLowerCase();
        const key = (targetRole || '').toLowerCase();
        if (/software engineer|software developer|developer|software|engineer|backend|frontend/.test(key)) {
            return /api|github|debug|project|code/.test(text);
        }
        if (/automation engineer|automation|qa|testing|tester/.test(key)) {
            return /automation|qa|script|workflow|testing/.test(text);
        }
        if (/data entry/.test(key)) {
            return /typing|excel|accuracy|data|office/.test(text);
        }
        if (/business analyst/.test(key)) {
            return /documentation|stakeholder|requirement|analysis|excel|communication/.test(text);
        }
        if (/hr executive|human resources|hr|recruiter|talent/.test(key)) {
            return /communication|screening|interview|people|process/.test(text);
        }
        return true;
    }

    function renderTestResults(results) {
        if (!Array.isArray(results) || results.length === 0) {
            testResults.classList.add('hidden');
            return;
        }
        testResults.innerHTML = results.map(result => `
            <div class="result-row">
                <div>${result.name}</div>
                <div class="${result.pass ? 'result-status-pass' : 'result-status-fail'}">${result.pass ? 'PASS' : 'FAIL'}</div>
            </div>
        `).join('');
        testResults.innerHTML += '<div class="summary-note">Internal tests verify schema, blur levels, role focus, salary realism, and unlock uniqueness.</div>';
        testResults.classList.remove('hidden');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const rawContext = {
            icpType: document.getElementById('icp_type').value,
            currentRole: document.getElementById('current_role').value,
            targetRole: document.getElementById('target_role').value,
            urgency: document.getElementById('urgency').value,
            skills: document.getElementById('skills').value,
            language: document.getElementById('language').value,
            vision: document.getElementById('vision').value
        };

        const { context, valid } = validateFormInputs(rawContext);

        if (!valid) return;

        loading.classList.remove('hidden');
        timelineContainer.classList.add('hidden');

        const loadingMessages = [
            'Analyzing profile...',
            'Building roadmap logic...',
            'Personalizing milestones...',
            'Validating schema...'
        ];

        let index = 0;

        const loadingInterval = setInterval(() => {
            loadingText.textContent =
                loadingMessages[index % loadingMessages.length];
            index++;
        }, 800);

        try {
            const response = await fetch(
                'http://localhost:5050/generate-roadmap',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(context)
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                console.error("Backend error:", errorData);
                throw new Error(errorData.error || "Backend API failed");
            }

            const dataFromApi = await response.json();

            let data = dataFromApi;

            if (!validateSchema(data)) {
                data = repairRoadmap(
                    data,
                    context.icpType
                );
            }

            currentData = data;

            renderExplanation(
                buildExplanationLines(
                    context,
                    determineRoleKey(
                        context.targetRole
                    )
                )
            );

            renderTimeline(data);
            renderJson(data);

            timelineContainer.classList.remove('hidden');
            jsonContainer.classList.add('hidden');

            btnTimeline.classList.add('active');
            btnJson.classList.remove('active');

        } catch (error) {
            console.error('Roadmap generation failed:', error);

            const fallbackData =
                generateGroundedRoadmap(context);

            currentData = fallbackData;

            renderTimeline(fallbackData);
            renderJson(fallbackData);

            timelineContainer.classList.remove('hidden');

            alert(
                'Backend failed. Showing fallback roadmap.'
            );

        } finally {
            clearInterval(loadingInterval);
            loading.classList.add('hidden');
        }
    });

});