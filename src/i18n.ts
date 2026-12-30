import type {Language} from './types';

export interface Translations {
  brandName: string;
  nav: {
    dashboard: string;
    campaign: string;
    contacts: string;
    templates: string;
    history: string;
    settings: string;
  };
  actions: {
    newCampaign: string;
    downloadSample: string;
    uploadExcel: string;
    saveList: string;
    removeInvalid: string;
    nextMessage: string;
    nextReview: string;
    back: string;
    saveTemplate: string;
    openWhatsApp: string;
    sendAndNext: string;
    markSentNext: string;
    skip: string;
    markBlocked: string;
    sendSms: string;
    callCustomer: string;
    exportBlocked: string;
    copyMessage: string;
    copied: string;
    exportExcel: string;
    exportCsv: string;
    startAutoSend: string;
    pause: string;
    resume: string;
    stop: string;
    resetQueue: string;
    delete: string;
    edit: string;
    save: string;
    cancel: string;
    useTemplate: string;
    useList: string;
    openRunner: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    stats: {
      totalLists: string;
      savedContacts: string;
      messagesSent: string;
      totalTemplates: string;
    };
    quickActionsTitle: string;
    recentCampaignsTitle: string;
    noCampaignsYet: string;
    noCampaignsHint: string;
    cards: {
      bulkTitle: string;
      bulkDesc: string;
      contactsTitle: string;
      contactsDesc: string;
      templatesTitle: string;
      templatesDesc: string;
      historyTitle: string;
      historyDesc: string;
    };
    modeReadyDirect: string;
    modeReadyApi: string;
  };
  wizard: {
    step1: string;
    step2: string;
    step3: string;
    campaignName: string;
    campaignNamePlaceholder: string;
    senderLabel: string;
    countryCode: string;
    tabs: {
      excel: string;
      manual: string;
      lists: string;
    };
    dropzoneTitle: string;
    dropzoneHint: string;
    manualHint: string;
    phoneCol: string;
    nameCol: string;
    amountCol: string;
    optionalNone: string;
    valid: string;
    invalid: string;
    duplicate: string;
    duplicateModeLabel: string;
    duplicateGroup: string;
    duplicateKeepAll: string;
    duplicateSkip: string;
    multiMeterNote: string;
    separateMeterNote: string;
    consumerNoLabel: string;
    metersLabel: string;
    insertMultiMeterTip: string;
    totalArrears: string;
    noRecipientsYet: string;
    searchPlaceholder: string;
    messageLabel: string;
    chooseTemplate: string;
    insertVariable: string;
    missingVarWarning: string;
    previewTitle: string;
    previewRowLabel: string;
    antiBanTitle: string;
    minDelay: string;
    maxDelay: string;
    seconds: string;
    modeDirectTitle: string;
    modeDirectDesc: string;
    modeApiTitle: string;
    modeApiDesc: string;
    apiNotConfiguredNote: string;
    estTime: string;
    minutes: string;
    currentRecipient: string;
    pacingReady: string;
    pacingWait: string;
    soundAlert: string;
    fixedSecLabel: string;
    directAutoHint: string;
    apiTemplateTitle: string;
    apiTemplateHint: string;
    apiTemplateName: string;
    apiTemplateLang: string;
    apiTemplateVars: string;
    apiTemplateAddVar: string;
    allDoneTitle: string;
    allDoneDesc: string;
    blockedFollowUpTitle: string;
    blockedFollowUpDesc: string;
    showBlockedOnly: string;
    status: {
      pending: string;
      sent: string;
      skipped: string;
      blocked: string;
      failed: string;
    };
  };
  contacts: {
    title: string;
    subtitle: string;
    empty: string;
    rowsCount: string;
    importNew: string;
  };
  templates: {
    title: string;
    subtitle: string;
    createNew: string;
    templateName: string;
    category: string;
    messageBody: string;
    catUtility: string;
    catBusiness: string;
    catGeneral: string;
  };
  history: {
    title: string;
    subtitle: string;
    empty: string;
    emptyHint: string;
    filterAll: string;
    filterCompleted: string;
    filterInProgress: string;
  };
  settings: {
    title: string;
    subtitle: string;
    senderProfileTitle: string;
    senderNameField: string;
    languageField: string;
    apiStatusTitle: string;
    apiConfigured: string;
    apiNotConfigured: string;
    apiEnvHint: string;
    antiBanGuideTitle: string;
    antiBanTips: string[];
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  mr: {
    brandName: 'संदेशसेतू',
    nav: {
      dashboard: 'डॅशबोर्ड',
      campaign: 'बल्क मेसेज मोहीम',
      contacts: 'थकबाकीदार याद्या',
      templates: 'मेसेज टेम्पलेट्स',
      history: 'अहवाल आणि इतिहास',
      settings: 'सेटिंग्ज आणि मार्गदर्शक',
    },
    actions: {
      newCampaign: 'नवीन मोहीम सुरू करा',
      downloadSample: 'नमुना Excel डाउनलोड',
      uploadExcel: 'Excel / CSV अपलोड करा',
      saveList: 'यादी जतन करा',
      removeInvalid: 'अवैध नंबर काढा',
      nextMessage: 'पुढे: मेसेज तयार करा',
      nextReview: 'पुढे: तपासा आणि पाठवा',
      back: 'मागे',
      saveTemplate: 'टेम्पलेट म्हणून जतन करा',
      openWhatsApp: 'WhatsApp वर पाठवा',
      sendAndNext: 'WhatsApp उघडा व पुढे जा',
      markSentNext: 'पाठवले म्हणून नोंदवा व पुढे जा',
      skip: 'वगळा',
      markBlocked: 'ब्लॉक / WA नाही',
      sendSms: 'SMS पाठवा',
      callCustomer: 'कॉल करा',
      exportBlocked: 'फॉलो-अप यादी Excel',
      copyMessage: 'मेसेज कॉपी करा',
      copied: 'कॉपी झाले',
      exportExcel: 'Excel अहवाल डाउनलोड',
      exportCsv: 'CSV डाउनलोड',
      startAutoSend: 'स्वयंचलित पाठवणे सुरू करा',
      pause: 'थांबवा (Pause)',
      resume: 'पुन्हा सुरू करा',
      stop: 'बंद करा',
      resetQueue: 'पुन्हा रांग सुरू करा',
      delete: 'काढा',
      edit: 'बदला',
      save: 'जतन करा',
      cancel: 'रद्द करा',
      useTemplate: 'हा टेम्पलेट वापरा',
      useList: 'या यादीवर मेसेज पाठवा',
      openRunner: 'मोहीम उघडा',
    },
    dashboard: {
      title: 'थकबाकी बल्क मेसेज पोर्टल',
      subtitle: 'Excel/CSV यादी अपलोड करून प्रत्येक ग्राहकाच्या अचूक थकबाकी रकमेसह WhatsApp स्मरणपत्र पाठवा.',
      stats: {
        totalLists: 'जतन केलेल्या याद्या',
        savedContacts: 'एकूण ग्राहक नोंदी',
        messagesSent: 'पाठवलेले मेसेज',
        totalTemplates: 'मेसेज टेम्पलेट्स',
      },
      quickActionsTitle: 'मुख्य सुविधा',
      recentCampaignsTitle: 'अलीकडील मोहिमा',
      noCampaignsYet: 'अद्याप कोणतीही मोहीम सुरू केलेली नाही',
      noCampaignsHint: 'थकबाकीदारांची Excel यादी अपलोड करून तुमची पहिली मोहीम सुरू करा.',
      cards: {
        bulkTitle: 'बल्क मेसेज मोहीम',
        bulkDesc: 'Excel मधून नंबर व थकबाकी रक्कम घेऊन वैयक्तिकृत मेसेज पाठवा.',
        contactsTitle: 'थकबाकीदार याद्या',
        contactsDesc: 'वारंवार वापरण्यासाठी विभागनिहाय ग्राहक याद्या जतन ठेवा.',
        templatesTitle: 'मेसेज टेम्पलेट्स',
        templatesDesc: 'मराठी व इंग्रजी थकबाकी स्मरणपत्र टेम्पलेट्स तयार व संपादित करा.',
        historyTitle: 'अहवाल आणि इतिहास',
        historyDesc: 'पाठवलेल्या मेसेजची स्थिती पहा आणि WhatsApp लिंकसह Excel काढा.',
      },
      modeReadyDirect: 'WhatsApp डायरेक्ट क्यू तयार आहे',
      modeReadyApi: 'WhatsApp Cloud API कनेक्ट आहे',
    },
    wizard: {
      step1: '१. नंबर आणि यादी',
      step2: '२. मेसेज तयार करा',
      step3: '३. तपासा आणि पाठवा',
      campaignName: 'मोहिमेचे नाव',
      campaignNamePlaceholder: 'उदा. पालघर ग्रामीण थकबाकी स्मरणपत्र - डिसेंबर २०२६',
      senderLabel: 'पाठवणारे कार्यालय',
      countryCode: 'देश कोड',
      tabs: {
        excel: 'Excel / CSV फाईल',
        manual: 'नंबर पेस्ट करा',
        lists: 'जतन याद्या',
      },
      dropzoneTitle: 'Excel (.xlsx, .xls) किंवा CSV फाईल येथे निवडा',
      dropzoneHint: 'फाईलमध्ये मोबाईल नंबर, ग्राहकाचे नाव आणि थकबाकी रक्कम (ARREARS) चे कॉलम असणे आवश्यक आहे.',
      manualHint: 'प्रत्येक ओळीवर किंवा स्वल्पविरामाने मोबाईल नंबर लिहा (उदा. 9820112233, 9820445566)',
      phoneCol: 'मोबाईल नंबर कॉलम',
      nameCol: 'ग्राहकाचे नाव कॉलम',
      amountCol: 'थकबाकी रक्कम कॉलम',
      optionalNone: 'निवडलेले नाही',
      valid: 'वैध नंबर',
      invalid: 'अवैध',
      duplicate: 'दुबार वगळले',
      duplicateModeLabel: 'एकाच नंबरवर अनेक ग्राहक क्रमांक असल्यास:',
      duplicateGroup: 'एकत्र करून १ मेसेज',
      duplicateKeepAll: 'प्रत्येक ग्राहक क्रमांकाला वेगळा मेसेज (शिफारस)',
      duplicateSkip: 'दुबार नंबर वगळा',
      multiMeterNote: 'ग्राहकांकडे अनेक मीटर सापडले — त्यांचे सर्व मीटर व एकूण थकबाकी एकत्र केली आहे.',
      separateMeterNote: 'ग्राहक क्रमांक एकाच मोबाईल नंबरवर आहेत — प्रत्येक ग्राहक क्रमांकासाठी वेगळा मेसेज जाईल.',
      consumerNoLabel: 'ग्राहक क्र.',
      metersLabel: 'मीटर',
      insertMultiMeterTip: 'एकत्रित मीटर यादी दाखवण्यासाठी {{METER_SUMMARY}} जोडा.',
      totalArrears: 'एकूण थकबाकी',
      noRecipientsYet: 'पुढे जाण्यासाठी किमान एक वैध मोबाईल नंबर जोडा किंवा Excel अपलोड करा.',
      searchPlaceholder: 'नाव, नंबर किंवा ग्राहक क्र. शोधा...',
      messageLabel: 'मेसेज मजकूर',
      chooseTemplate: 'जतन केलेला टेम्पलेट निवडा',
      insertVariable: 'कॉलम व्हेरिएबल जोडा (क्लिक करा):',
      missingVarWarning: 'काही व्हेरिएबल अपलोड केलेल्या कॉलममध्ये सापडले नाहीत:',
      previewTitle: 'थेट WhatsApp प्रिव्ह्यू',
      previewRowLabel: 'ग्राहक नमुना',
      antiBanTitle: 'अँटी-बॅन वेळ अंतर (Pacing Interval)',
      minDelay: 'किमान अंतर',
      maxDelay: 'कमाल अंतर',
      seconds: 'सेकंद',
      modeDirectTitle: 'WhatsApp डायरेक्ट क्यू (मोफत / त्वरित)',
      modeDirectDesc: 'प्रत्येक ग्राहकासाठी वैयक्तिक मेसेजसह थेट WhatsApp Web/App उघडतो. API की ची गरज नाही.',
      modeApiTitle: 'WhatsApp Cloud API (स्वयंचलित)',
      modeApiDesc: 'सर्व्हरवरून ठराविक वेळेच्या अंतराने आपोआप सर्व मेसेज पाठवतो.',
      apiNotConfiguredNote: 'सर्व्हरवर WHATSAPP_ACCESS_TOKEN आणि WHATSAPP_PHONE_NUMBER_ID सेट केल्यावर स्वयंचलित API मोड सुरू होईल. तोपर्यंत तुम्ही डायरेक्ट क्यू किंवा Excel WhatsApp लिंक एक्सपोर्ट सहज वापरू शकता.',
      estTime: 'अंदाजित वेळ',
      minutes: 'मिनिटे',
      currentRecipient: 'सध्याचा ग्राहक',
      pacingReady: 'पुढील मेसेज पाठवण्यासाठी तयार',
      pacingWait: 'पुढील सुरक्षित मेसेजसाठी प्रतीक्षा',
      soundAlert: 'वेळ पूर्ण होताच आवाज',
      fixedSecLabel: 'नियमित सेकंद:',
      directAutoHint: 'वरील बटनावर क्लिक करा: WhatsApp उघडेल, पाठवले म्हणून नोंद होईल आणि पुढील ग्राहकासाठी अचूक ३० सेकंद टाइमर सुरू होईल. वेळ पूर्ण होताच आवाज येईल.',
      apiTemplateTitle: 'Approved Meta Template (नवीन ग्राहकांसाठी ऑटो-सेंड)',
      apiTemplateHint: 'पहिल्यांदा मेसेज पाठवण्यासाठी Meta Business Manager मधील मंजूर Template नाव टाका (उदा. arrears_reminder). रिकामे ठेवल्यास साधा text मेसेज जाईल.',
      apiTemplateName: 'Template नाव',
      apiTemplateLang: 'भाषा कोड',
      apiTemplateVars: 'Body Variables ({{1}}, {{2}}... साठी कॉलम निवडा)',
      apiTemplateAddVar: '+ व्हेरिएबल जोडा',
      allDoneTitle: 'सर्व ग्राहकांवरील प्रक्रिया पूर्ण झाली!',
      allDoneDesc: 'तुम्ही खालील बटनावरून WhatsApp लिंक आणि स्थितीसह संपूर्ण Excel अहवाल डाउनलोड करू शकता.',
      blockedFollowUpTitle: 'ब्लॉक किंवा WhatsApp नसलेले ग्राहक',
      blockedFollowUpDesc: 'या ग्राहकांना WhatsApp वरून मेसेज गेला नाही. तुम्ही खालील यादीतून त्यांना थेट SMS किंवा फोन कॉल करून कळवू शकता किंवा वेगळी फॉलो-अप Excel डाउनलोड करू शकता.',
      showBlockedOnly: 'फक्त ब्लॉक यादी पहा',
      status: {
        pending: 'प्रलंबित',
        sent: 'पाठवले',
        skipped: 'वगळले',
        blocked: 'ब्लॉक / WA नाही',
        failed: 'अयशस्वी',
      },
    },
    contacts: {
      title: 'थकबाकीदार याद्या',
      subtitle: 'अपलोड केलेल्या विभागनिहाय याद्या जतन ठेवा आणि थेट मोहिमेत वापरा.',
      empty: 'कोणतीही जतन केलेली यादी नाही',
      rowsCount: 'नोंदी',
      importNew: 'नवीन Excel यादी जोडा',
    },
    templates: {
      title: 'मेसेज टेम्पलेट्स',
      subtitle: 'थकबाकी स्मरणपत्राचे तयार मराठी व इंग्रजी टेम्पलेट्स सांभाळा.',
      createNew: 'नवीन टेम्पलेट तयार करा',
      templateName: 'टेम्पलेटचे नाव',
      category: 'प्रकार',
      messageBody: 'मेसेज मजकूर',
      catUtility: 'वीज / युटिलिटी',
      catBusiness: 'व्यवसाय / बिल',
      catGeneral: 'सामान्य',
    },
    history: {
      title: 'अहवाल आणि इतिहास',
      subtitle: 'सर्व मोहिमांचा तपशील, पाठवलेल्या मेसेजची संख्या आणि Excel अहवाल डाउनलोड करा.',
      empty: 'अद्याप कोणताही इतिहास उपलब्ध नाही',
      emptyHint: 'मोहीम तयार करून मेसेज पाठवायला सुरुवात केल्यावर अहवाल येथे दिसेल.',
      filterAll: 'सर्व',
      filterCompleted: 'पूर्ण',
      filterInProgress: 'सुरू असलेल्या',
    },
    settings: {
      title: 'सेटिंग्ज आणि मार्गदर्शक',
      subtitle: 'कार्यालयाचे नाव, भाषा, WhatsApp API स्थिती आणि सुरक्षित मेसेजिंग नियम.',
      senderProfileTitle: 'कार्यालय तपशील',
      senderNameField: 'पाठवणारे कार्यालय / विभाग नाव',
      languageField: 'ॲप भाषा (Language)',
      apiStatusTitle: 'WhatsApp Cloud API स्थिती',
      apiConfigured: 'कनेक्ट आहे — स्वयंचलित पाठवणे सुरू',
      apiNotConfigured: 'कनेक्ट नाही — सध्या डायरेक्ट क्यू मोड सक्रिय',
      apiEnvHint: 'स्वयंचलित बल्क API पाठवण्यासाठी सर्व्हरच्या Environment Variables मध्ये WHATSAPP_ACCESS_TOKEN आणि WHATSAPP_PHONE_NUMBER_ID जोडा.',
      antiBanGuideTitle: 'सुरक्षित बल्क मेसेजिंग (Anti-Ban) मार्गदर्शक',
      antiBanTips: [
        'एकावेळी १५–३० सेकंदांचे अंतर ठेवून मेसेज पाठवल्यास WhatsApp नंबर ब्लॉक होण्याचा धोका कमी राहतो.',
        'मेसेजमध्ये नेहमी ग्राहकाचे नाव, ग्राहक क्रमांक आणि अचूक थकबाकी रक्कम ({{ARREARS}}) ठेवा जेणेकरून प्रत्येक मेसेज वेगळा व अधिकृत वाटेल.',
        'एका दिवसात नवीन नंबरवरून मोठ्या प्रमाणावर मेसेज पाठवण्याऐवजी ५०–१०० ग्राहकांचे छोटे गट (batches) करून पाठवा.',
        'Excel अहवाल एक्सपोर्ट केल्यास प्रत्येक ओळीवर थेट WhatsApp लिंक तयार होते जी तुम्ही इतर कर्मचाऱ्यांसोबत शेअर करू शकता.',
      ],
    },
  },
  en: {
    brandName: 'SandeshSetu',
    nav: {
      dashboard: 'Dashboard',
      campaign: 'Bulk Campaign',
      contacts: 'Contact Lists',
      templates: 'Templates',
      history: 'Reports & History',
      settings: 'Settings & Guide',
    },
    actions: {
      newCampaign: 'New Campaign',
      downloadSample: 'Download Sample Excel',
      uploadExcel: 'Upload Excel / CSV',
      saveList: 'Save as List',
      removeInvalid: 'Remove Invalid',
      nextMessage: 'Next: Write Message',
      nextReview: 'Next: Review & Send',
      back: 'Back',
      saveTemplate: 'Save as Template',
      openWhatsApp: 'Open in WhatsApp',
      sendAndNext: 'Open WhatsApp & Next',
      markSentNext: 'Mark Sent & Next',
      skip: 'Skip',
      markBlocked: 'Blocked / No WA',
      sendSms: 'Send SMS',
      callCustomer: 'Call',
      exportBlocked: 'Export Follow-up Excel',
      copyMessage: 'Copy Message',
      copied: 'Copied',
      exportExcel: 'Export Excel Report',
      exportCsv: 'Export CSV',
      startAutoSend: 'Start Automated Send',
      pause: 'Pause',
      resume: 'Resume',
      stop: 'Stop',
      resetQueue: 'Restart Queue',
      delete: 'Delete',
      edit: 'Edit',
      save: 'Save',
      cancel: 'Cancel',
      useTemplate: 'Use Template',
      useList: 'Send to List',
      openRunner: 'Open Campaign',
    },
    dashboard: {
      title: 'Overdue Bill Bulk Messaging Portal',
      subtitle: 'Upload an Excel/CSV sheet to send personalized WhatsApp reminders with each customer’s exact pending arrears amount.',
      stats: {
        totalLists: 'Saved Lists',
        savedContacts: 'Total Records',
        messagesSent: 'Messages Sent',
        totalTemplates: 'Templates',
      },
      quickActionsTitle: 'Workspace Modules',
      recentCampaignsTitle: 'Recent Campaigns',
      noCampaignsYet: 'No campaigns started yet',
      noCampaignsHint: 'Upload a defaulter Excel sheet to launch your first reminder campaign.',
      cards: {
        bulkTitle: 'Bulk Campaign',
        bulkDesc: 'Import numbers and arrears from Excel to send personalized messages.',
        contactsTitle: 'Contact Lists',
        contactsDesc: 'Keep reusable section-wise consumer lists organized locally.',
        templatesTitle: 'Message Templates',
        templatesDesc: 'Manage ready Marathi and bilingual overdue reminder templates.',
        historyTitle: 'Reports & History',
        historyDesc: 'Track delivery progress and export reports with clickable wa.me links.',
      },
      modeReadyDirect: 'WhatsApp Direct Queue Ready',
      modeReadyApi: 'WhatsApp Cloud API Connected',
    },
    wizard: {
      step1: '1. Numbers & List',
      step2: '2. Write Message',
      step3: '3. Review & Send',
      campaignName: 'Campaign Name',
      campaignNamePlaceholder: 'e.g. Palghar Rural Arrears Reminder - Dec 2026',
      senderLabel: 'Sender Office',
      countryCode: 'Country Code',
      tabs: {
        excel: 'Excel / CSV File',
        manual: 'Paste Numbers',
        lists: 'Saved Lists',
      },
      dropzoneTitle: 'Choose an Excel (.xlsx, .xls) or CSV file',
      dropzoneHint: 'Include columns for Mobile Number, Consumer Name, and Arrears Amount.',
      manualHint: 'Enter numbers separated by new lines or commas (e.g. 9820112233, 9820445566)',
      phoneCol: 'Mobile Number Column',
      nameCol: 'Consumer Name Column',
      amountCol: 'Arrears Amount Column',
      optionalNone: 'Not mapped',
      valid: 'Valid',
      invalid: 'Invalid',
      duplicate: 'Duplicates skipped',
      duplicateModeLabel: 'When multiple consumer numbers share a mobile:',
      duplicateGroup: 'Combine into 1 message',
      duplicateKeepAll: 'Separate message per consumer no. (Recommended)',
      duplicateSkip: 'Skip duplicates',
      multiMeterNote: 'customers have multiple meters — combined their meters and total arrears.',
      separateMeterNote: 'consumer numbers share a mobile number — each will receive a separate message.',
      consumerNoLabel: 'Consumer No.',
      metersLabel: 'meters',
      insertMultiMeterTip: 'Insert {{METER_SUMMARY}} to list each meter and its pending amount.',
      totalArrears: 'Total Arrears',
      noRecipientsYet: 'Upload an Excel/CSV file or paste at least one valid mobile number to continue.',
      searchPlaceholder: 'Search name, number, or consumer ID...',
      messageLabel: 'Message Body',
      chooseTemplate: 'Load Saved Template',
      insertVariable: 'Insert Column Variable (click):',
      missingVarWarning: 'Some variables were not found in your uploaded columns:',
      previewTitle: 'Live WhatsApp Preview',
      previewRowLabel: 'Sample Row',
      antiBanTitle: 'Anti-Ban Pacing Interval',
      minDelay: 'Min Delay',
      maxDelay: 'Max Delay',
      seconds: 'sec',
      modeDirectTitle: 'WhatsApp Direct Queue (Free / Instant)',
      modeDirectDesc: 'Opens pre-filled WhatsApp Web/App chat for each customer. No API key required.',
      modeApiTitle: 'WhatsApp Cloud API (Automated)',
      modeApiDesc: 'Dispatches messages automatically from the server using randomized intervals.',
      apiNotConfiguredNote: 'Configure WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the server to enable automatic Cloud API dispatch. Direct Queue and Excel wa.me export work immediately.',
      estTime: 'Est. Time',
      minutes: 'min',
      currentRecipient: 'Current Recipient',
      pacingReady: 'Ready to send next message',
      pacingWait: 'Recommended cooldown timer',
      soundAlert: 'Sound alert when ready',
      fixedSecLabel: 'Fixed sec:',
      directAutoHint: 'One click opens WhatsApp, marks sent, and starts the exact countdown for the next customer. A chime plays as soon as the timer hits zero.',
      apiTemplateTitle: 'Approved Meta Template (for cold automated sends)',
      apiTemplateHint: 'Enter an approved Meta template name for first-time reminders (e.g. arrears_reminder). Leave blank to send plain text.',
      apiTemplateName: 'Template Name',
      apiTemplateLang: 'Language Code',
      apiTemplateVars: 'Body Variables (map columns for {{1}}, {{2}}...)',
      apiTemplateAddVar: '+ Add Variable',
      allDoneTitle: 'All recipients processed!',
      allDoneDesc: 'Download your updated Excel report including delivery statuses and WhatsApp links.',
      blockedFollowUpTitle: 'Blocked or No-WhatsApp Customers',
      blockedFollowUpDesc: 'These customers could not be reached on WhatsApp. Contact them directly via SMS or Phone Call below, or export a dedicated follow-up Excel sheet.',
      showBlockedOnly: 'Show Blocked Only',
      status: {
        pending: 'Pending',
        sent: 'Sent',
        skipped: 'Skipped',
        blocked: 'Blocked / No WA',
        failed: 'Failed',
      },
    },
    contacts: {
      title: 'Contact Lists',
      subtitle: 'Store reusable section-wise consumer lists and launch campaigns quickly.',
      empty: 'No saved contact lists yet',
      rowsCount: 'records',
      importNew: 'Import New Excel List',
    },
    templates: {
      title: 'Message Templates',
      subtitle: 'Create and edit overdue reminder templates with dynamic placeholders.',
      createNew: 'New Template',
      templateName: 'Template Name',
      category: 'Category',
      messageBody: 'Message Text',
      catUtility: 'Utility / Bill',
      catBusiness: 'Business / Invoice',
      catGeneral: 'General',
    },
    history: {
      title: 'Reports & History',
      subtitle: 'Review completed or ongoing campaigns and export detailed Excel sheets.',
      empty: 'No campaign history yet',
      emptyHint: 'Reports will appear here once you launch a bulk messaging campaign.',
      filterAll: 'All',
      filterCompleted: 'Completed',
      filterInProgress: 'In Progress',
    },
    settings: {
      title: 'Settings & Guide',
      subtitle: 'Office sender name, language preference, API status, and safe messaging tips.',
      senderProfileTitle: 'Sender Profile',
      senderNameField: 'Office / Department Name',
      languageField: 'Interface Language',
      apiStatusTitle: 'WhatsApp Cloud API Status',
      apiConfigured: 'Connected — automated server dispatch available',
      apiNotConfigured: 'Not configured — using Direct Queue mode',
      apiEnvHint: 'Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in server environment variables to activate Cloud API dispatch.',
      antiBanGuideTitle: 'Safe Bulk Messaging (Anti-Ban) Tips',
      antiBanTips: [
        'Keep a random 15–30 second interval between messages to reduce the risk of WhatsApp rate limits.',
        'Always personalize each reminder with Consumer Name, Consumer ID, and exact Arrears ({{ARREARS}}) so every message is unique.',
        'Send in manageable batches of 50–100 contacts rather than thousands at once from a new number.',
        'Export the Excel report to share clickable WhatsApp links directly with section engineers or field staff.',
      ],
    },
  },
};
