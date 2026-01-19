import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

// EdPEx Categories (หมวด 1-7)
const edpexCategories = [
  { categoryNumber: 1, nameTh: 'การนำองค์กร', nameEn: 'Leadership', maxScore: 120, categoryType: 'process' },
  { categoryNumber: 2, nameTh: 'กลยุทธ์', nameEn: 'Strategy', maxScore: 85, categoryType: 'process' },
  { categoryNumber: 3, nameTh: 'ลูกค้า', nameEn: 'Customers', maxScore: 85, categoryType: 'process' },
  { categoryNumber: 4, nameTh: 'การวัด การวิเคราะห์ และการจัดการความรู้', nameEn: 'Measurement, Analysis, and Knowledge Management', maxScore: 90, categoryType: 'process' },
  { categoryNumber: 5, nameTh: 'บุคลากร', nameEn: 'Workforce', maxScore: 85, categoryType: 'process' },
  { categoryNumber: 6, nameTh: 'ระบบปฏิบัติการ', nameEn: 'Operations', maxScore: 85, categoryType: 'process' },
  { categoryNumber: 7, nameTh: 'ผลลัพธ์', nameEn: 'Results', maxScore: 450, categoryType: 'result' },
];

// EdPEx Items (หัวข้อย่อย)
const edpexItems = [
  // หมวด 1: การนำองค์กร
  { categoryNumber: 1, itemCode: '1.1', nameTh: 'การนำองค์กรโดยผู้นำระดับสูง', nameEn: 'Senior Leadership', maxScore: 70, sortOrder: 1 },
  { categoryNumber: 1, itemCode: '1.2', nameTh: 'การกำกับดูแลและความรับผิดชอบต่อสังคม', nameEn: 'Governance and Societal Contributions', maxScore: 50, sortOrder: 2 },
  
  // หมวด 2: กลยุทธ์
  { categoryNumber: 2, itemCode: '2.1', nameTh: 'การจัดทำกลยุทธ์', nameEn: 'Strategy Development', maxScore: 45, sortOrder: 1 },
  { categoryNumber: 2, itemCode: '2.2', nameTh: 'การนำกลยุทธ์ไปปฏิบัติ', nameEn: 'Strategy Implementation', maxScore: 40, sortOrder: 2 },
  
  // หมวด 3: ลูกค้า
  { categoryNumber: 3, itemCode: '3.1', nameTh: 'เสียงของลูกค้า', nameEn: 'Voice of the Customer', maxScore: 40, sortOrder: 1 },
  { categoryNumber: 3, itemCode: '3.2', nameTh: 'ความผูกพันของลูกค้า', nameEn: 'Customer Engagement', maxScore: 45, sortOrder: 2 },
  
  // หมวด 4: การวัด การวิเคราะห์ และการจัดการความรู้
  { categoryNumber: 4, itemCode: '4.1', nameTh: 'การวัด การวิเคราะห์ และการปรับปรุงผลการดำเนินการขององค์กร', nameEn: 'Measurement, Analysis, and Improvement of Organizational Performance', maxScore: 45, sortOrder: 1 },
  { categoryNumber: 4, itemCode: '4.2', nameTh: 'การจัดการความรู้ สารสนเทศ และเทคโนโลยีสารสนเทศ', nameEn: 'Knowledge Management, Information, and Information Technology', maxScore: 45, sortOrder: 2 },
  
  // หมวด 5: บุคลากร
  { categoryNumber: 5, itemCode: '5.1', nameTh: 'สภาพแวดล้อมของบุคลากร', nameEn: 'Workforce Environment', maxScore: 40, sortOrder: 1 },
  { categoryNumber: 5, itemCode: '5.2', nameTh: 'ความผูกพันของบุคลากร', nameEn: 'Workforce Engagement', maxScore: 45, sortOrder: 2 },
  
  // หมวด 6: ระบบปฏิบัติการ
  { categoryNumber: 6, itemCode: '6.1', nameTh: 'กระบวนการทำงาน', nameEn: 'Work Processes', maxScore: 45, sortOrder: 1 },
  { categoryNumber: 6, itemCode: '6.2', nameTh: 'ประสิทธิผลของการปฏิบัติการ', nameEn: 'Operational Effectiveness', maxScore: 40, sortOrder: 2 },
  
  // หมวด 7: ผลลัพธ์
  { categoryNumber: 7, itemCode: '7.1', nameTh: 'ผลลัพธ์ด้านการเรียนรู้ของผู้เรียนและกระบวนการ', nameEn: 'Student Learning and Process Results', maxScore: 120, sortOrder: 1 },
  { categoryNumber: 7, itemCode: '7.2', nameTh: 'ผลลัพธ์ด้านการมุ่งเน้นลูกค้า', nameEn: 'Customer-Focused Results', maxScore: 80, sortOrder: 2 },
  { categoryNumber: 7, itemCode: '7.3', nameTh: 'ผลลัพธ์ด้านการมุ่งเน้นบุคลากร', nameEn: 'Workforce-Focused Results', maxScore: 80, sortOrder: 3 },
  { categoryNumber: 7, itemCode: '7.4', nameTh: 'ผลลัพธ์ด้านการนำองค์กรและการกำกับดูแล', nameEn: 'Leadership and Governance Results', maxScore: 80, sortOrder: 4 },
  { categoryNumber: 7, itemCode: '7.5', nameTh: 'ผลลัพธ์ด้านงบประมาณ การเงิน และตลาด', nameEn: 'Budgetary, Financial, and Market Results', maxScore: 90, sortOrder: 5 },
];

// KPI Categories (ด้านตัวชี้วัด)
const kpiCategories = [
  { code: 'GRAD', nameTh: 'ด้านผลิตบัณฑิต', nameEn: 'Graduate Production', sortOrder: 1 },
  { code: 'RES', nameTh: 'ด้านวิจัยและบริการวิชาการ', nameEn: 'Research and Academic Services', sortOrder: 2 },
  { code: 'ADM', nameTh: 'ด้านบริหารจัดการ', nameEn: 'Administration', sortOrder: 3 },
];

// Fiscal Years
const fiscalYears = [
  { year: 2566, isActive: true },
  { year: 2567, isActive: true },
  { year: 2568, isActive: true },
];

async function seed() {
  const connection = await mysql.createConnection(DATABASE_URL);
  
  try {
    console.log('🌱 Starting seed...');
    
    // Insert KPI Categories
    console.log('📁 Inserting KPI categories...');
    for (const cat of kpiCategories) {
      await connection.execute(
        `INSERT INTO categories (code, nameTh, nameEn, sortOrder) 
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE nameTh = VALUES(nameTh), nameEn = VALUES(nameEn)`,
        [cat.code, cat.nameTh, cat.nameEn, cat.sortOrder]
      );
    }
    console.log(`✅ Inserted ${kpiCategories.length} KPI categories`);
    
    // Insert Fiscal Years
    console.log('📅 Inserting fiscal years...');
    for (const fy of fiscalYears) {
      await connection.execute(
        `INSERT INTO fiscal_years (year, isActive) 
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE isActive = VALUES(isActive)`,
        [fy.year, fy.isActive]
      );
    }
    console.log(`✅ Inserted ${fiscalYears.length} fiscal years`);
    
    // Insert EdPEx Categories
    console.log('📊 Inserting EdPEx categories...');
    for (const cat of edpexCategories) {
      await connection.execute(
        `INSERT INTO edpex_categories (categoryNumber, nameTh, nameEn, maxScore, categoryType) 
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE nameTh = VALUES(nameTh), nameEn = VALUES(nameEn), maxScore = VALUES(maxScore)`,
        [cat.categoryNumber, cat.nameTh, cat.nameEn, cat.maxScore, cat.categoryType]
      );
    }
    console.log(`✅ Inserted ${edpexCategories.length} EdPEx categories`);
    
    // Get category IDs
    const [categoryRows] = await connection.execute('SELECT id, categoryNumber FROM edpex_categories');
    const categoryMap = new Map(categoryRows.map(r => [r.categoryNumber, r.id]));
    
    // Insert EdPEx Items
    console.log('📋 Inserting EdPEx items...');
    for (const item of edpexItems) {
      const categoryId = categoryMap.get(item.categoryNumber);
      if (categoryId) {
        await connection.execute(
          `INSERT INTO edpex_items (edpexCategoryId, itemCode, nameTh, nameEn, maxScore, sortOrder) 
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE nameTh = VALUES(nameTh), nameEn = VALUES(nameEn), maxScore = VALUES(maxScore)`,
          [categoryId, item.itemCode, item.nameTh, item.nameEn, item.maxScore, item.sortOrder]
        );
      }
    }
    console.log(`✅ Inserted ${edpexItems.length} EdPEx items`);
    
    console.log('🎉 Seed completed successfully!');
    
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

seed().catch(console.error);
