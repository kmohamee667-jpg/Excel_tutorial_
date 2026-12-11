/*
  ==========================================================
  بيانات المحاضرات والدروس
  ==========================================================

  هيكل كل درس:
  {
    id:       معرّف فريد للدرس (لا يتكرر أبدًا)،
    title:    عنوان الدرس،
    duration: المدة (مثال: "08:30")،
    summary:  ملخص قصير،
    video:    مصدر الفيديو (انظر الأنواع أدناه)،
    resources: [ { title: "اسم الملف", url: "الرابط أو المسار" } ]  (اختياري)
  }

  أنواع الفيديو المدعومة:
  - رابط YouTube عادي:  "https://www.youtube.com/watch?v=XXXXXXXXXXX"
  - رابط YouTube قصير:  "https://youtu.be/XXXXXXXXXXX"
  - ملف MP4 خارجي:     "https://example.com/video.mp4"
  - ملف محلي نسبي:      "videos/lec1.mp4"   (ضع الملف داخل مجلد videos)
  - رابط تضمين آخر (iframe): أي رابط embed آخر (مثل Google Drive preview)
*/

const LECTURES = [
  {
    id: "lec1",
    title: "OverView For The Project | نظره عامه عن المشروع",
    description: "في الفيديو دا هنبص علي المشروع الي هنبنيه إن شاء الله خلال الكورس عشان نكون فاهمين هنشتغل ازاي ونشتغل ب نظام",
    lessons: [
      {
        id: "l1-1",
        title: "نظره عامه علي المشروع",
        duration: "00:10",
        summary: "هنبص علي صفحات المشروع وكل صفحه متكونه من ايه وازاي كل الصفحات مربوطه ببعض عشان نرتب الشغل",
        video: "https://www.w3schools.com/html/mov_bbb.mp4",
        resources: [
          { title: "دليل واجهة Excel الرسمي", url: "https://support.microsoft.com/excel" }
        ]
      }
    ]
  },
  {
    id: "lec2",
    title: "Excel Tutorial (Project Design) | بداية المشروع والتصميم",
    description: "محاضرة عملية لتصميم مشروع Excel وإنشاء الصفحات والجداول وتنظيمها بشكل منظم",
    lessons: [
      {
        id: "l2-1",
        title: "Excel Tutorial (Project Design)",
        duration: "00:00",
        summary: "هننشئ شيتات المشروع ونرتبها، وبعدها نصمم الجداول ونظبط الأعمدة والحدود والتنسيق عشان كل حاجة تبقى جاهزة للشغل والمعادلات",
        video: "https://www.youtube.com/watch?v=5CKLfNxqkCU",
        resources: [
          { title: "مرجع تنسيق أوراق العمل والجداول في Excel", url: "https://support.microsoft.com/excel" }
        ]
      }
    ]
  },
  {
    id: "lec3",
    title: "Excel Formulas | بداية الشغل في المعادلات",
    description: "هنبدأ بقى في شغل المعادلات عملياً داخل المشروع خطوة بخطوة ونطبقها على بيانات الشيت",
    lessons: [
      {
        id: "l3-1",
        title: "حساب توتال الدرجات",
        duration: "00:00",
        summary: "هنتعلم إزاي نحسب مجموع وتوتال الدرجات بدقة باستخدام المعادلات المناسبة في Excel",
        video: "https://youtu.be/TlAhLIQ1JiM",
        resources: [
          { title: "دالة SUM في Excel من مايكروسوفت", url: "https://support.microsoft.com/excel" }
        ]
      }
    ]
  }
];
