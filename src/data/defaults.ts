import type {ContactList, MessageTemplate, RowData} from '../types';

export const DEFAULT_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl-msedcl-mr',
    title: 'महावितरण थकबाकी स्मरणपत्र (मराठी)',
    category: 'utility',
    updatedAt: '2026-12-29T09:00:00.000Z',
    body: `प्रिय ग्राहक *{{Consumer Name}}*,

ग्राहक क्र.: *{{CONSUMER NUMBER}}*
विभाग: {{Name of Section Office}}

आपल्या वीज देयकाची थकबाकी रक्कम *₹{{ARREARS}}* प्रलंबित आहे (अंतिम दिनांक: {{Due Date}}).
खंडित होणारी वीज सेवा टाळण्यासाठी कृपया तात्काळ ऑनलाइन किंवा नजीकच्या केंद्रावर भरणा करावा.

अधिक माहितीसाठी संपर्क: {{Name of Engineer}}

आपला नम्र,
*महावितरण विभाग*`,
  },
  {
    id: 'tpl-bilingual',
    title: 'द्विभाषिक थकबाकी सूचना (MR + EN)',
    category: 'utility',
    updatedAt: '2026-12-29T09:00:00.000Z',
    body: `प्रिय ग्राहक *{{Consumer Name}}*,
आपला ग्राहक क्रमांक *{{CONSUMER NUMBER}}* असून आपल्याकडे *₹{{ARREARS}}* थकबाकी आहे. कृपया वीजपुरवठा खंडित होण्यापूर्वी तात्काळ देयक भरावे.

Dear *{{Consumer Name}}*,
Your bill amount of *₹{{ARREARS}}* for Consumer No. *{{CONSUMER NUMBER}}* is overdue. Kindly pay immediately to avoid disconnection.

संपर्क / Contact: {{Name of Engineer}} ({{Name of Section Office}})`,
  },
  {
    id: 'tpl-business-mr',
    title: 'व्यवसाय / बिल पेमेंट स्मरणपत्र',
    category: 'business',
    updatedAt: '2026-12-29T09:00:00.000Z',
    body: `नमस्कार *{{Consumer Name}}*,

आपल्या खात्यावरील प्रलंबित रक्कम *₹{{ARREARS}}* बाकी आहे (संदर्भ क्र.: {{CONSUMER NUMBER}}).
कृपया शक्य तितक्या लवकर रक्कम जमा करून आम्हाला पावती पाठवावी. काही अडचण असल्यास या मेसेजला उत्तर द्यावे.

धन्यवाद!`,
  },
  {
    id: 'tpl-multi-meter-mr',
    title: 'अनेक मीटर एकत्रित थकबाकी स्मरणपत्र (Multi-Meter)',
    category: 'utility',
    updatedAt: '2026-12-29T09:44:00.000Z',
    body: `प्रिय ग्राहक *{{Consumer Name}}*,

विभाग: {{Name of Section Office}}
आपल्या मोबाईल नंबरशी जोडलेल्या *{{METER_COUNT}}* मीटरवरील थकबाकी खालीलप्रमाणे आहे:

{{METER_SUMMARY}}

एकूण प्रलंबित थकबाकी: *₹{{ARREARS}}* (अंतिम दिनांक: {{Due Date}})
कृपया वीजपुरवठा खंडित होण्यापूर्वी तात्काळ भरणा करावा.

संपर्क: {{Name of Engineer}}`,
  },
];

export const SAMPLE_DEFAULTER_ROWS: RowData[] = [
  {
    'Name of Section Office': 'Palghar Rural',
    'Name of Engineer': 'J.E. Palghar Rural',
    'CONSUMER NUMBER': '001245890123',
    'Consumer Name': 'Vasant Constructions',
    'Mobile Number': '9820112233',
    ARREARS: '14850',
    'Due Date': '31-12-2026',
  },
  {
    'Name of Section Office': 'Palghar Rural',
    'Name of Engineer': 'J.E. Palghar Rural',
    'CONSUMER NUMBER': '001245890198',
    'Consumer Name': 'Vasant Constructions',
    'Mobile Number': '9820112233',
    ARREARS: '3600',
    'Due Date': '31-12-2026',
  },
  {
    'Name of Section Office': 'Palghar Rural',
    'Name of Engineer': 'J.E. Palghar Rural',
    'CONSUMER NUMBER': '001245890247',
    'Consumer Name': 'Salim Ismail Kharbe',
    'Mobile Number': '9820445566',
    ARREARS: '4320',
    'Due Date': '31-12-2026',
  },
  {
    'Name of Section Office': 'Boisar East',
    'Name of Engineer': 'J.E. Boisar East',
    'CONSUMER NUMBER': '001245890388',
    'Consumer Name': 'Akshay Patil',
    'Mobile Number': '9820778899',
    ARREARS: '2950',
    'Due Date': '31-12-2026',
  },
  {
    'Name of Section Office': 'Boisar East',
    'Name of Engineer': 'J.E. Boisar East',
    'CONSUMER NUMBER': '001245890412',
    'Consumer Name': 'Sunita Ramesh More',
    'Mobile Number': '9765110022',
    ARREARS: '7640',
    'Due Date': '31-12-2026',
  },
  {
    'Name of Section Office': 'Dahanu Sub-Div',
    'Name of Engineer': 'J.E. Dahanu',
    'CONSUMER NUMBER': '001245890519',
    'Consumer Name': 'Prakash Kulkarni',
    'Mobile Number': '9158223344',
    ARREARS: '11200',
    'Due Date': '31-12-2026',
  },
];

export const DEFAULT_CONTACT_LISTS: ContactList[] = [
  {
    id: 'list-sample-palghar',
    name: 'नमुना थकबाकीदार यादी (Sample List)',
    columns: [
      'Name of Section Office',
      'Name of Engineer',
      'CONSUMER NUMBER',
      'Consumer Name',
      'Mobile Number',
      'ARREARS',
      'Due Date',
    ],
    rows: SAMPLE_DEFAULTER_ROWS,
    phoneColumn: 'Mobile Number',
    nameColumn: 'Consumer Name',
    amountColumn: 'ARREARS',
    createdAt: '2026-12-29T09:00:00.000Z',
  },
];
