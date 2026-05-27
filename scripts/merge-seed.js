const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, '../src/database/migrations');
const initSeedFile = path.join(migrationsDir, '1710000000000-InitSeedData.ts');

const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.ts') && !f.includes('InitSeedData') && !f.endsWith('.spec.ts'));

if (files.length === 0) {
  console.log('✅ No rogue seed files found. InitSeedData is clean.');
  process.exit(0);
}

let initContent = fs.readFileSync(initSeedFile, 'utf8');

for (const file of files) {
  const filePath = path.join(migrationsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Extract all imports from the rogue file to move them to InitSeedData (basic string match)
  const importRegex = /import\s+.*?from\s+['"].*?['"];?/g;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const importStatement = match[0];
    // If the import is not already in InitSeedData, add it to the top
    if (!initContent.includes(importStatement)) {
      initContent = importStatement + '\n' + initContent;
    }
  }

  // Extract everything inside up()
  const upMatch = content.match(/public async up[^\{]*\{([\s\S]*?)\}\s*public async down/);
  if (upMatch && upMatch[1]) {
    const upBody = upMatch[1].trim();
    
    // Find the end of up() in InitSeedData
    const initUpEndIndex = initContent.indexOf('public async down');
    if (initUpEndIndex !== -1) {
      // Find the last closing brace before 'public async down'
      const textBeforeDown = initContent.substring(0, initUpEndIndex);
      const lastBraceIndex = textBeforeDown.lastIndexOf('}');
      
      if (lastBraceIndex !== -1) {
        const injected = `\n    // --- Auto-merged from ${file} ---\n    ${upBody}\n  `;
        initContent = initContent.substring(0, lastBraceIndex) + injected + initContent.substring(lastBraceIndex);
        console.log(`✅ Merged logic from ${file} into InitSeedData.ts`);
        
        // delete the old file
        fs.unlinkSync(filePath);
        // try deleting spec file if exists
        const specFile = filePath.replace('.ts', '.spec.ts');
        if (fs.existsSync(specFile)) {
           fs.unlinkSync(specFile);
        }
      }
    }
  } else {
    console.log(`⚠️ Could not automatically parse up() method in ${file}. Please merge manually.`);
  }
}

fs.writeFileSync(initSeedFile, initContent, 'utf8');
console.log('🎉 Quá trình tự động gộp (merge) Seed Data hoàn tất!');
