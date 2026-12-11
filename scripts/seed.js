require('dotenv').config();
const path = require('path');
const fs = require('fs');
const connectDB = require('../config/db');
const { cloudinary } = require('../config/cloudinary');
const Box = require('../models/Box');
const Podcast = require('../models/Podcast');
const GroupSession = require('../models/GroupSession');
const AssessmentQuestion = require('../models/AssessmentQuestion');

const PUBLIC_DIR = path.resolve(__dirname, '../../frontend/public');

const hasCloudinary =
  Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
  Boolean(process.env.CLOUDINARY_API_KEY) &&
  Boolean(process.env.CLOUDINARY_API_SECRET);

async function uploadAsset(relativePath, folder, resourceType = 'auto') {
  const fullPath = path.join(PUBLIC_DIR, relativePath);
  if (!hasCloudinary || !fs.existsSync(fullPath)) {
    return `/${relativePath.replace(/\\/g, '/')}`;
  }

  try {
    const res = await cloudinary.uploader.upload(fullPath, {
      folder,
      resource_type: resourceType,
      use_filename: true,
      unique_filename: false,
      overwrite: true,
    });
    console.log(`Uploaded: ${relativePath} -> ${res.secure_url}`);
    return res.secure_url;
  } catch (err) {
    console.warn(`Upload failed for ${relativePath}, keeping local path:`, err.message);
    return `/${relativePath.replace(/\\/g, '/')}`;
  }
}

function getNextFriday(weeksAhead = 0, hour = 18, minute = 0) {
  const d = new Date();
  const day = d.getDay();
  let diff = 5 - day;
  if (diff <= 0) diff += 7;
  d.setDate(d.getDate() + diff + weeksAhead * 7);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function seed() {
  await connectDB();

  if (!hasCloudinary) {
    console.log('Cloudinary credentials not found in .env — using local paths as fallback.');
  } else {
    console.log('Uploading box assets to Cloudinary...');
  }

  // رفع ملفات صندوق القلق
  const anxietyBooks = [
    { id: 'b1', title: 'دليل التعافي المتكامل من القلق والهلع', subtitle: 'رحلة الفهم والسيطرة والعلاج السلوكي', local: 'books/anxiety-recovery-guide.pdf', pages: 8 },
    { id: 'b2', title: 'الاستشارة النفسية والطبية لاضطراب القلق العام', subtitle: 'التقييم العيادي الأولي وخارطة الطريق', local: 'books/anxiety-specialized-consultation.pdf', pages: 10 },
    { id: 'b3', title: 'دليل الاستغاثة النفسية وخطة الطوارئ', subtitle: 'إرشادات فورية للتعامل مع نوبات الهلع الحادة', local: 'books/anxiety-emergency-protocol.pdf', pages: 3 },
    { id: 'b4', title: 'مهمة ترويض تنين الأميغدالا', subtitle: 'دليل الأكاديمية العصبية لمواجهة مشاعر الخوف', local: 'books/amygdala-taming-guide.pdf', pages: 10 },
    { id: 'b5', title: 'ملحمة استعادة القلعة: الخروج من الضباب', subtitle: 'إعادة بناء التوازن النفسي خطوة بخطوة', local: 'books/castle-recovery-epic.pdf', pages: 10 },
    { id: 'b6', title: 'ملحمة استعادة القلعة: كراس التدريبات', subtitle: 'تطبيقات وتمارين سلوكية عملية', local: 'books/castle-recovery-workbook.pdf', pages: 5 },
  ];

  const uploadedAnxietyBooks = [];
  for (const b of anxietyBooks) {
    const fileUrl = await uploadAsset(b.local, 'rafeeq/books', 'raw');
    uploadedAnxietyBooks.push({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      file: fileUrl,
      type: 'pdf',
      pages: b.pages,
    });
  }

  const clinicalScales = [
    { id: 'cs1', title: 'مقياس اضطراب القلق العام (GAD-7)', subtitle: 'Generalized Anxiety Disorder-7 المعتمد دولياً', local: 'measurements/gad7-anxiety-scale.pdf', pages: 1 },
    { id: 'cs2', title: 'مقياس هاملتون لتقدير القلق (HARS)', subtitle: 'Hamilton Anxiety Rating Scale لتقييم الأعراض الجسدية والنفسية', local: 'measurements/hamilton-anxiety-scale.pdf', pages: 2 },
    { id: 'cs3', title: 'مقياس الاكتئاب والقلق والضغوط (Arabic DASS-21)', subtitle: 'النسخة العربية المعتمدة ثلاثية المحاور', local: 'measurements/arabic-dass21.pdf', pages: 2 },
    { id: 'cs4', title: 'استمارة تطبيق مقياس DASS-21', subtitle: 'نموذج الإجابة العيادية المباشرة', local: 'measurements/dass21-response-form.pdf', pages: 1 },
    { id: 'cs5', title: 'سلم استراتيجيات المواجهة (Lazarus & Folkman)', subtitle: 'استراتيجيات التكيف مع الضغوط والأزمات', local: 'measurements/lazarus-folkman-coping.pdf', pages: 3 },
  ];

  const uploadedScales = [];
  for (const s of clinicalScales) {
    const fileUrl = await uploadAsset(s.local, 'rafeeq/measurements', 'raw');
    uploadedScales.push({
      id: s.id,
      title: s.title,
      subtitle: s.subtitle,
      file: fileUrl,
      type: 'pdf',
      pages: s.pages,
    });
  }

  const cardImages = {
    belly: await uploadAsset('cards/card-belly-breathing.jpg', 'rafeeq/cards', 'image'),
    b878: await uploadAsset('cards/card-breathing-878.jpg', 'rafeeq/cards', 'image'),
    thoughts: await uploadAsset('cards/card-challenge-thoughts.jpg', 'rafeeq/cards', 'image'),
    grounding: await uploadAsset('cards/card-grounding-54321.jpg', 'rafeeq/cards', 'image'),
  };

  // ملفات صندوق الاكتئاب
  const depBooks = [
    { id: 'db1', title: 'دليل رحلة التعافي من الاكتئاب', subtitle: 'ملحمة استعادة القلعة', local: 'books/depression-recovery-guide.pdf', pages: 9 },
    { id: 'db2', title: 'دليل الاستشارة الطبية للاكتئاب', subtitle: 'للمراجعة مع الطبيب', local: 'books/depression-medical-consultation.pdf', pages: 10 },
  ];

  const uploadedDepBooks = [];
  for (const b of depBooks) {
    const fileUrl = await uploadAsset(b.local, 'rafeeq/books', 'raw');
    uploadedDepBooks.push({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      file: fileUrl,
      type: 'pdf',
      pages: b.pages,
    });
  }

  const boxesData = [
    {
      id: 'box-anxiety',
      name: 'صندوق القلق',
      nameEn: 'Anxiety Relief Kit',
      emoji: '🔵',
      price: 3500,
      currency: 'دج',
      color: '#4A8BB5',
      colorLight: 'rgba(74, 139, 181, 0.1)',
      gradient: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)',
      description: 'حقيبة علاجية متكاملة للتعامل مع القلق ونوبات الهلع، تضم أدلة علمية وكتيبات استرشادية وبطاقات تقنيات عملية معتمدة.',
      shortDesc: 'أدوات وبروتوكولات علاجية لمواجهة القلق والهلع',
      targetSymptoms: ['قلق عام', 'نوبات هلع', 'توتر مزمن', 'تسارع ضربات القلب', 'أفكار مقلقة'],
      rating: 4.9,
      purchasesCount: 0,
      isActive: true,
      patientContent: {
        booklets: uploadedAnxietyBooks,
        cards: [
          {
            id: 'c-breath-belly',
            type: 'technique',
            title: 'التنفس البطني',
            subtitle: 'توسيع البطن للتهدئة الفورية',
            image: cardImages.belly,
            color: '#E8A87C',
            badge: 'بطاقة مساعدة',
            content: '1. يد على البطن\n2. شهيق ببطء (توسع البطن)\n3. حبس لحظة\n4. زفير ببطء\n\nاشعر بالهدوء والاتزان.',
          },
          {
            id: 'c-breath-878',
            type: 'technique',
            title: 'تقنية التنفس 8-7-8',
            subtitle: 'إعادة ضبط إيقاع الجهاز العصبي',
            image: cardImages.b878,
            color: '#4A8BB5',
            badge: 'بطاقة مساعدة',
            content: '• شهيق: 4 ثوانٍ\n• حبس: 7 ثوانٍ\n• زفير: 8 ثوانٍ\n\nكرر الدورة 4 مرات ليهدأ عقلك.',
          },
          {
            id: 'c-challenge-thoughts',
            type: 'technique',
            title: 'تحدي الأفكار التلقائية',
            subtitle: 'أفكارك ليست دائماً حقيقة',
            image: cardImages.thoughts,
            color: '#7FB285',
            badge: 'بطاقة مساعدة',
            content: '1. حدد الفكرة المقلقة\n2. اسأل: هل هي حقيقة؟\n3. ما هو البديل العقلاني؟\n\nأفكارك ليست دائماً حقيقة.',
          },
          {
            id: 'c-grounding-54321',
            type: 'technique',
            title: 'تقنية التأريض 5-4-3-2-1',
            subtitle: 'عُد إلى الحاضر في لحظة',
            image: cardImages.grounding,
            color: '#2D5F7E',
            badge: 'بطاقة مساعدة',
            content: '• 5 أشياء تراها\n• 4 أشياء تلمسها\n• 3 أصوات تسمعها\n• 2 روائح تشمها\n• 1 طعم تذوقه\n\nعُد إلى الحاضر في لحظة.',
          },
        ],
        worksheets: [
          {
            id: 'w1',
            title: 'ورقة تفكيك فكرة القلق',
            description: 'اكتب الفكرة المقلقة وتحداها بأسئلة الفحص العقلاني',
            fields: ['الفكرة المقلقة', 'ما مدى واقعيتها؟', 'الدليل المنطقي المعاكس', 'الفكرة البديلة المتزنة'],
          },
        ],
      },
      specialistContent: {
        booklets: uploadedAnxietyBooks,
        clinicalScales: uploadedScales,
        assessments: [
          {
            id: 'gad7',
            name: 'مقياس القلق العام (GAD-7)',
            description: 'الاستبيان المعتمد عالمياً لقياس مستوى القلق',
            questions: [
              'هل تلاحقك العصبية والشد العصبي؟',
              'هل تجد صعوبة في إيقاف فكرة قلقة؟',
              'هل تقلق بشأن أشياء كثيرة في وقت واحد؟',
              'هل تجد صعوبة في الجلوس براحة؟',
              'هل تشعر بتململ وعدم استقرار حركي؟',
              'هل تثار وتغضب بسرعة؟',
              'هل ينتابك خوف مفاجئ كأن شيئاً سيئاً سيحدث؟',
            ],
            scoring: { min: 5, mild: 10, moderate: 15, severe: 21 },
          },
        ],
        protocols: [
          { id: 'p1', title: 'بروتوكول CBT للقلق', content: 'خطة جلسات العلاج المعرفي السلوكي للقلق وإدارة نوبات الهلع.' },
          { id: 'p2', title: 'مخطط دائرة القلق البصري', content: 'شرح كيف تتشابك الأفكار التلقائية مع المشاعر والأعراض الجسدية.' },
        ],
      },
    },
    {
      id: 'box-ocd',
      name: 'صندوق الوسواس القهري',
      nameEn: 'OCD Management Kit',
      emoji: '🟢',
      price: 2500,
      currency: 'دج',
      color: '#7FB285',
      colorLight: 'rgba(127, 178, 133, 0.1)',
      gradient: 'linear-gradient(135deg, #4a7d50, #7FB285)',
      description: 'حزمة متكاملة لإدارة الوسواس القهري تساعدك على فهم الطقوس القهرية ومواجهتها بأدوات علمية مثبتة.',
      shortDesc: 'أدوات علاجية لمواجهة الوسواس القهري',
      targetSymptoms: ['أفكار وسواسية', 'طقوس قهرية', 'التحقق المتكرر', 'الخوف من الأذى'],
      rating: 4.7,
      purchasesCount: 0,
      isActive: true,
      patientContent: {
        booklets: [],
        cards: [
          {
            id: 'oc1',
            type: 'info',
            title: 'ما هو الوسواس القهري؟',
            subtitle: 'فهم الحلقة الوسواسية',
            color: '#7FB285',
            badge: 'فهم المرض',
            content: 'الوسواس القهري له جزءان:\n\n• الأفكار الوسواسية: أفكار دخيلة متكررة تسبب القلق\n• السلوكيات القهرية: أفعال تكررها لتخفيف القلق مؤقتاً\n\nالحل: مواجهة الفكرة دون تنفيذ السلوك القهري.',
          },
          {
            id: 'oc3',
            type: 'technique',
            title: 'تأجيل الطقس (تقنية ERP)',
            subtitle: 'التعرض ومنع الاستجابة',
            color: '#E8A87C',
            badge: 'تقنية ERP',
            content: '1. لاحظ الفكرة الوسواسية بدون حكم\n2. اضبط مؤقتاً لـ 5 دقائق\n3. خلال الانتظار افعل شيئاً آخر\n4. تعلّم أن القلق يخف لوحده تدريجياً.',
          },
        ],
        worksheets: [],
      },
      specialistContent: {
        booklets: [],
        clinicalScales: [],
        assessments: [
          {
            id: 'ybocs',
            name: 'مقياس ييل-براون للوسواس (Y-BOCS)',
            description: 'الاستبيان المعتمد عالمياً لقياس شدة الوسواس القهري',
            questions: [
              'كم من وقتك تستغرق الأفكار الوسواسية؟',
              'كيف يؤثر الوسواس على حياتك اليومية؟',
              'ما مدى انزعاجك من الأفكار الوسواسية؟',
              'كيف تقاوم الأفكار الوسواسية؟',
              'كيف تتحكم في أفكارك الوسواسية؟',
            ],
            scoring: { min: 8, mild: 16, moderate: 24, severe: 40 },
          },
        ],
        protocols: [
          { id: 'erp1', title: 'دليل بروتوكول ERP', content: 'خطوات تطبيق التعرض ومنع الاستجابة مع المستفيد.' },
        ],
      },
    },
    {
      id: 'box-depression',
      name: 'صندوق الاكتئاب',
      nameEn: 'Depression & Activation Kit',
      emoji: '🟠',
      price: 2800,
      currency: 'دج',
      color: '#E8A87C',
      colorLight: 'rgba(232, 168, 124, 0.1)',
      gradient: 'linear-gradient(135deg, #b5673a, #E8A87C)',
      description: 'حزمة التنشيط السلوكي لمساعدتك على كسر دائرة الاكتئاب والعودة لحياتك بخطوات صغيرة وممنهجة.',
      shortDesc: 'أدوات علاجية لمواجهة الاكتئاب',
      targetSymptoms: ['حزن مستمر', 'فقدان الاهتمام', 'إرهاق', 'عزلة اجتماعية'],
      rating: 4.9,
      purchasesCount: 0,
      isActive: true,
      patientContent: {
        booklets: uploadedDepBooks,
        cards: [
          {
            id: 'dc1',
            type: 'info',
            title: 'لماذا تشعر أنك بطارية فارغة؟',
            subtitle: 'علم الدماغ والمزاج',
            color: '#E8A87C',
            badge: 'علم الدماغ',
            content: 'الاكتئاب يقلل السيروتونين والدوبامين مؤقتاً. الحركة الصغيرة هي التي تولّد الدافع وليس العكس. ابدأ بأصغر خطوة ممكنة.',
          },
          {
            id: 'dc2',
            type: 'technique',
            title: 'خدعة الخطوات الميكروسكوبية',
            subtitle: 'التنشيط السلوكي التدريجي',
            color: '#7FB285',
            badge: 'تنشيط سلوكي',
            content: 'بدلاً من مهمة كبيرة، اختر خطوة صغيرة جداً تستغرق دقيقتين فقط. كل إنجاز صغير يفرز جرعة دوبامين تعطيك طاقة للخطوة التالية.',
          },
        ],
        worksheets: [
          {
            id: 'dw1',
            title: 'مخطط المهام اليومية الصغيرة',
            description: 'حدد 3 مهام صغيرة جداً لكل يوم',
            fields: ['المهمة الأولى', 'المهمة الثانية', 'المهمة الثالثة', 'ماذا أنجزت اليوم؟'],
          },
        ],
      },
      specialistContent: {
        booklets: uploadedDepBooks,
        clinicalScales: [],
        assessments: [
          {
            id: 'phq9',
            name: 'مقياس PHQ-9 للاكتئاب',
            description: 'الاستبيان المعتمد لتقييم شدة الاكتئاب',
            questions: [
              'قلة الرغبة والمتعة في أداء أي شيء؟',
              'الشعور بالإحباط واليأس والكآبة؟',
              'صعوبة شديدة في النوم أو نوم مفرط؟',
              'الإحساس الدائم بالتعب وفقدان الطاقة؟',
              'ضعف الشهية أو الأكل بشكل مفرط؟',
            ],
            scoring: { min: 5, mild: 10, moderate: 15, severe: 27 },
          },
        ],
        protocols: [
          { id: 'ba1', title: 'دليل بروتوكول التنشيط السلوكي', content: 'كيفية إعادة دمج الزائر في الأنشطة الإيجابية تدريجياً.' },
        ],
      },
    },
  ];

  for (const box of boxesData) {
    await Box.findOneAndUpdate({ id: box.id }, box, { upsert: true, new: true });
  }
  console.log(`Seeded ${boxesData.length} boxes.`);

  const podcastsData = [
    {
      id: 'pod-1',
      title: 'أسرار النوم الصحي',
      host: 'د. أمال بوعلام',
      description: 'كيف تحسّن جودة نومك وتتخلص من الأرق نهائياً. جلسة استماع ممتعة ومريحة.',
      duration: '28 دقيقة / حلقة',
      episodes: 6,
      price: 500,
      currency: 'دج',
      category: 'نوم وراحة',
      color: '#4A8BB5',
      gradient: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)',
      cover: '🌙',
      tags: ['نوم', 'راحة', 'أرق'],
      rating: 4.9,
      listens: 0,
      isFree: false,
      isActive: true,
    },
    {
      id: 'pod-2',
      title: 'تأملات الهدوء اليومي',
      host: 'د. سارة حمزة',
      description: 'جلسات تأمل موجهة تساعدك على تهدئة العقل والتحرر من التوتر اليومي.',
      duration: '20 دقيقة / حلقة',
      episodes: 10,
      price: 700,
      currency: 'دج',
      category: 'تأمل وتنفس',
      color: '#7FB285',
      gradient: 'linear-gradient(135deg, #4a7d50, #7FB285)',
      cover: '🧘',
      tags: ['تأمل', 'تنفس', 'هدوء'],
      rating: 4.8,
      listens: 0,
      isFree: false,
      isActive: true,
    },
    {
      id: 'pod-3',
      title: 'كسر دائرة القلق',
      host: 'د. كريم مزيان',
      description: 'فهم القلق وإدارته بطرق علمية مبسطة. برنامج متكامل من 8 حلقات.',
      duration: '35 دقيقة / حلقة',
      episodes: 8,
      price: 800,
      currency: 'دج',
      category: 'قلق واسترخاء',
      color: '#E8A87C',
      gradient: 'linear-gradient(135deg, #b5673a, #E8A87C)',
      cover: '💆',
      tags: ['قلق', 'علاج', 'تقنيات'],
      rating: 4.95,
      listens: 0,
      isFree: false,
      isActive: true,
    },
    {
      id: 'pod-4',
      title: 'صوت الشفاء — موسيقى علاجية',
      host: 'فريق رفيقك الذكي',
      description: 'مقطوعات صوتية هادئة مصممة علمياً لتخفيف التوتر وتحسين المزاج.',
      duration: '45 دقيقة',
      episodes: 12,
      price: 0,
      currency: 'دج',
      category: 'موسيقى علاجية',
      color: '#2D5F7E',
      gradient: 'linear-gradient(135deg, #1a3d55, #2D5F7E)',
      cover: '🎵',
      tags: ['موسيقى', 'استرخاء', 'شفاء'],
      rating: 4.7,
      listens: 0,
      isFree: true,
      isActive: true,
    },
  ];

  for (const pod of podcastsData) {
    await Podcast.findOneAndUpdate({ id: pod.id }, pod, { upsert: true, new: true });
  }
  console.log(`Seeded ${podcastsData.length} podcasts.`);

  const sessionsData = [
    {
      id: 'gs-1',
      title: 'جلسة إدارة القلق',
      specialist: 'د. أمال بوعلام',
      scheduledAt: getNextFriday(0, 18, 0),
      durationMinutes: 90,
      time: '18:00 – 19:30',
      seats: 12,
      topic: 'تقنيات التهدئة الفورية وإدارة نوبات القلق',
      color: '#4A8BB5',
      gradient: 'linear-gradient(135deg, #2D5F7E, #4A8BB5)',
      isActive: true,
    },
    {
      id: 'gs-2',
      title: 'جلسة الدعم العاطفي',
      specialist: 'د. نور الهدى قاسمي',
      scheduledAt: getNextFriday(1, 17, 0),
      durationMinutes: 90,
      time: '17:00 – 18:30',
      seats: 10,
      topic: 'التحدث عن مشاعرك في بيئة آمنة وداعمة',
      color: '#7FB285',
      gradient: 'linear-gradient(135deg, #4a7d50, #7FB285)',
      isActive: true,
    },
    {
      id: 'gs-3',
      title: 'ورشة النوم الصحي',
      specialist: 'د. سارة حمزة',
      scheduledAt: getNextFriday(2, 19, 0),
      durationMinutes: 60,
      time: '19:00 – 20:00',
      seats: 15,
      topic: 'أسرار النوم العميق والتخلص من الأرق نهائياً',
      color: '#E8A87C',
      gradient: 'linear-gradient(135deg, #b5673a, #E8A87C)',
      isActive: true,
    },
  ];

  for (const gs of sessionsData) {
    await GroupSession.findOneAndUpdate({ id: gs.id }, gs, { upsert: true, new: true });
  }
  console.log(`Seeded ${sessionsData.length} group sessions.`);

  const questionsData = [
    { id: 'q1', text: 'هل تشعر بقلة الرغبة والمتعة في فعل أي شيء؟', category: 'depression', type: 'psych', order: 1 },
    { id: 'q2', text: 'هل تشعر بالحزن أو اليأس أو الكآبة بشكل متكرر؟', category: 'depression', type: 'psych', order: 2 },
    { id: 'q3', text: 'هل تعاني من صعوبة في النوم أو تنام أكثر من المعتاد؟', category: 'depression', type: 'psych', order: 3 },
    { id: 'q4', text: 'هل تشعر بالتعب الشديد وفقدان الطاقة حتى بدون مجهود؟', category: 'depression', type: 'psych', order: 4 },
    { id: 'q5', text: 'هل تشعر بالعصبية والتوتر والقلق المستمر؟', category: 'anxiety', type: 'psych', order: 5 },
    { id: 'q6', text: 'هل تجد صعوبة في إيقاف التفكير القلق أو التحكم فيه؟', category: 'anxiety', type: 'psych', order: 6 },
    { id: 'q7', text: 'هل تقلق بشأن أشياء كثيرة في آنٍ واحد؟', category: 'anxiety', type: 'psych', order: 7 },
    { id: 'q8', text: 'هل تجد صعوبة في التركيز على ما تقوم به؟', category: 'both', type: 'psych', order: 8 },
    { id: 'q9', text: 'هل تعاني من صداع متكرر أو ثقل مستمر في الرأس؟', category: 'medical', type: 'medical', order: 9 },
    { id: 'q10', text: 'هل تشعر بضيق أو ألم في الصدر بدون سبب واضح؟', category: 'medical', type: 'medical', order: 10 },
    { id: 'q11', text: 'هل تعاني من مشاكل في الجهاز الهضمي (غثيان، إسهال، آلام بطن)؟', category: 'medical', type: 'medical', order: 11 },
    { id: 'q12', text: 'هل لاحظت تغيراً كبيراً في وزنك مؤخراً بدون سبب واضح؟', category: 'medical', type: 'medical', order: 12 },
    { id: 'q13', text: 'هل تعاني من ضيق في التنفس أو إحساس بالاختناق أحياناً؟', category: 'medical', type: 'medical', order: 13 },
    { id: 'q14', text: 'هل تشعر بخدر أو تنميل في أجزاء من جسمك؟', category: 'medical', type: 'medical', order: 14 },
    { id: 'q15', text: 'هل لاحظت تغيراً في ضربات قلبك (سرعة أو بطء غير طبيعي)؟', category: 'medical', type: 'medical', order: 15 },
    { id: 'q16', text: 'هل تشعر بإرهاق جسدي شديد حتى بعد الراحة الكاملة؟', category: 'medical', type: 'medical', order: 16 },
  ];

  for (const q of questionsData) {
    await AssessmentQuestion.findOneAndUpdate({ id: q.id }, q, { upsert: true, new: true });
  }
  console.log(`Seeded ${questionsData.length} assessment questions.`);

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
