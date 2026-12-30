import React from 'react'
import Link from 'next/link'
import AdSense from '@/app/_components/AdSense'
import ContentSections, { type ContentSection } from '@/app/_components/ContentSections'
import FaqList, { type Faq } from '@/app/_components/FaqList'
import HeroBoard from '@/app/_components/HeroBoard'
import JsonLd from '@/app/_components/JsonLd'
import ReadingPage from '@/app/_components/ReadingPage'
import { breadcrumbSchema, pageMetadata } from '@/lib/site'

const PATH = '/saanp-seedhi'

export const metadata = pageMetadata({
  path: PATH,
  title: 'Saanp Seedhi Game Online: सांप सीढ़ी मुफ़्त खेलें',
  description:
    'सांप सीढ़ी ऑनलाइन मुफ़्त खेलें। दोस्तों के साथ, बॉट के साथ या एक ही फ़ोन पर 4 खिलाड़ी तक। कोई डाउनलोड या अकाउंट नहीं। जानिए Saanp Seedhi कैसे खेलते हैं।',
  locale: 'hi_IN',
})

const SECTIONS: ContentSection[] = [
  {
    heading: 'सांप सीढ़ी कैसे खेलते हैं?',
    paragraphs: ['इस खेल में 2 से 4 खिलाड़ी होते हैं और बोर्ड पर 1 से 100 तक खाने होते हैं। जो सबसे पहले 100 पर पहुंचता है, वही जीतता है।'],
    listItems: [
      'सभी खिलाड़ी बारी-बारी से पासा फेंकते हैं और उतने ही खाने आगे बढ़ते हैं।',
      'सीढ़ी के नीचे वाले खाने पर रुके, तो सीधे ऊपर चढ़ जाते हैं।',
      'सांप के मुंह वाले खाने पर रुके, तो उसकी पूंछ तक नीचे आ जाते हैं।',
      'पासे पर 6 आए, तो एक बार और पासा फेंकने को मिलता है।',
      'जीतने के लिए ठीक 100 पर पहुंचना ज़रूरी है। ज़्यादा नंबर आए, तो गोटी वहीं रहती है।',
    ],
    listType: 'ordered',
  },
  {
    heading: 'दोस्तों के साथ ऑनलाइन कैसे खेलें?',
    paragraphs: [],
    listItems: [
      '[ऑनलाइन रूम](/play/online) खोलें और अपना नाम लिखें।',
      'खिलाड़ियों की संख्या चुनें और **Create room** दबाएं।',
      '**WhatsApp** बटन से दोस्तों को लिंक भेजें।',
      'सबके आते ही खेल अपने आप शुरू हो जाता है।',
    ],
    listType: 'ordered',
    after: ['सब एक ही जगह बैठे हैं? तो [एक ही फ़ोन पर](/play/offline?setup=1) बारी-बारी से खेलें।'],
  },
  {
    heading: 'क्या शुरू करने के लिए 6 लाना ज़रूरी है?',
    paragraphs: [
      'कई घरों में गोटी तभी खुलती है जब पासे पर 6 आए। हमारे गेम में **Quick start** चालू रहता है, इसलिए सब पहले खाने से सीधे शुरू करते हैं। पुराने तरीके से खेलना हो, तो खेल शुरू करने से पहले इसे बंद कर दें।',
    ],
  },
  {
    heading: 'सांप सीढ़ी का बोर्ड और ड्राइंग प्रिंट करें',
    paragraphs: [
      'बिना इंटरनेट के खेलना है या स्कूल के लिए ड्राइंग चाहिए? [सांप सीढ़ी का बोर्ड यहां से प्रिंट करें](/printable-snake-and-ladder-board)। साथ में कागज़ का पासा और गोटियां भी मिलती हैं, और आप अपने सांप और सीढ़ियां खुद भी बना सकते हैं।',
    ],
  },
  {
    heading: 'यह खेल कहां से आया?',
    paragraphs: [
      'सांप सीढ़ी की शुरुआत भारत में हुई। पुराने समय में इसे मोक्ष पटम या ज्ञान चौपड़ जैसे नामों से जाना जाता था। सीढ़ियां अच्छे कर्मों को दिखाती थीं और सांप बुरे कर्मों को। बाद में यह खेल इंग्लैंड पहुंचा और Snakes and Ladders कहलाया। पूरी कहानी [अंग्रेज़ी लेख](/blog/history-of-snakes-and-ladders) में पढ़ें।',
    ],
  },
]

const FAQS: Faq[] = [
  {
    question: 'क्या यह गेम मुफ़्त है?',
    answer: 'हां, पूरा गेम मुफ़्त है। न कुछ डाउनलोड करना है और न अकाउंट बनाना है।',
  },
  {
    question: 'सांप सीढ़ी को अंग्रेज़ी में क्या कहते हैं?',
    answer: 'अंग्रेज़ी में इसे Snakes and Ladders या Snake and Ladder कहते हैं। अमेरिका में इसका एक रूप Chutes and Ladders के नाम से मिलता है।',
  },
  {
    question: 'Saanp Seedhi की सही स्पेलिंग क्या है?',
    answer: 'अंग्रेज़ी अक्षरों में लोग इसे Saanp Seedhi, Saanp Seedi, Sap Sidi या Sap Seedi लिखते हैं। सब एक ही खेल के नाम हैं।',
  },
  {
    question: 'क्या अकेले भी खेल सकते हैं?',
    answer: 'हां। **अभी खेलें** दबाएं और बॉट के साथ खेल तुरंत शुरू हो जाएगा। बॉट का पासा भी आपके पासे जैसा ही होता है।',
  },
  {
    question: 'बोर्ड पर कितने सांप और सीढ़ियां हैं?',
    answer: 'हमारे बोर्ड पर 8 सांप और 6 सीढ़ियां हैं। सबसे लंबी सीढ़ी 13 से 46 तक जाती है, और 99 वाला सांप आपको 41 पर ले आता है।',
  },
  {
    question: 'क्या गेम हिंदी में है?',
    answer: 'यह पेज हिंदी में है, लेकिन गेम के बटन अभी अंग्रेज़ी में हैं।',
  },
]

export default function SaanpSeedhiPage() {
  return (
    <ReadingPage>
      <AdSense />
      <JsonLd data={breadcrumbSchema([{ name: 'सांप सीढ़ी', path: PATH }])} />
      <div lang="hi" className="mx-auto max-w-6xl">
        <div className="mb-20 grid items-center gap-x-20 gap-y-12 lg:grid-cols-2">
          <div>
            <h1 className="mb-6 text-4xl font-bold leading-snug sm:text-5xl sm:leading-snug">सांप सीढ़ी ऑनलाइन खेलें</h1>
            <p className="mb-10 max-w-md text-xl leading-relaxed text-ink-muted">
              बचपन का वही खेल, अब आपके फ़ोन पर। दोस्तों के साथ खेलें या बॉट के साथ, बिना डाउनलोड और बिना अकाउंट के।
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/play/offline?play=1" rel="nofollow" className="rounded-lg bg-board-500 px-8 py-3 text-lg font-bold text-secondary-900 no-underline hover:bg-board-400">अभी खेलें</Link>
              <Link href="/play/online" className="rounded-lg border border-secondary-600 px-8 py-3 text-lg font-bold text-secondary-100 no-underline hover:bg-secondary-800">दोस्तों के साथ खेलें</Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md"><HeroBoard /></div>
        </div>
        <div className="max-w-2xl space-y-14">
          <ContentSections sections={SECTIONS} />
          <section>
            <h2 className="mb-6 text-2xl font-bold">अक्सर पूछे जाने वाले सवाल</h2>
            <FaqList faqs={FAQS} />
          </section>
        </div>
      </div>
    </ReadingPage>
  )
}
