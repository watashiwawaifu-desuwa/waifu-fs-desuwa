// สลับ "manual" (เลือกเอง) กับ "weekly" (เรียงตามยอดสัปดาห์นี้)
// ถ้าสัปดาห์นี้ยังไม่มียอด ระบบจะแสดงรายการที่เลือกไว้ก่อน
export const cardMode: "manual" | "weekly" = "weekly";

// โหมด weekly รวมเรื่องใหม่อัตโนมัติ ถ้าอยากซ่อนเรื่องไหนเฉพาะสไลด์ ให้ใส่ slug ในรายการนี้
export const hiddenWeeklyCards: string[] = [
  // "the-100-curses-of-illeston-mansion",
];

// การ์ดที่ใช้ตอนเลือกเองหรือยังไม่มียอด เรียงตามบรรทัด ลบบรรทัดหรือเติม // ข้างหน้าเพื่อซ่อน
// คัดลอก slug จาก works.ts มาใส่ได้เลย
export const cards = [
  "a-rankers-guide-to-the-good-life",
  "civil-service-hunters-grade-s-resignation-log",
  "i-became-the-heavenly-demon-cults-son-in-law-too-quickly",
  "return-of-the-disaster-class-young-lord",
  "the-100-curses-of-illeston-mansion",
  "the-reluctant-dictator-for-life",
  "returning-chaebol-heir-delivers-sweet-revenge",
  "i-became-the-necromancer-of-the-academy",
  "surviving-the-assassin-academy-as-a-professor",
];

// แก้รูปและลิงก์ที่ public/banners/banners.txt ได้เลย
export const promos = "/banners/banners.txt";

export const cardSeconds = 10;
export const bannerSeconds = 12;
