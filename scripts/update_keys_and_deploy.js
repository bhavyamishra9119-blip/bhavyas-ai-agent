const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Retrieve arguments
const url = process.argv[2];
const key = process.argv[3];

if (!url || !key) {
  console.log('\n❌ Error: Missing Supabase URL or Anon Key.');
  console.log('Usage: node update_keys_and_deploy.js "YOUR_SUPABASE_URL" "YOUR_SUPABASE_ANON_KEY"\n');
  process.exit(1);
}

const appJsPath = path.join(__dirname, 'app.js');

try {
  let content = fs.readFileSync(appJsPath, 'utf8');

  // Replace placeholders in app.js
  content = content.replace(/const SUPABASE_URL = ".*?";/, `const SUPABASE_URL = "${url}";`);
  content = content.replace(/const SUPABASE_KEY = ".*?";/, `const SUPABASE_KEY = "${key}";`);

  fs.writeFileSync(appJsPath, content, 'utf8');
  console.log('\n✅ Local app.js successfully configured with your Supabase credentials!');

  // Trigger Vercel deploy
  console.log('🚀 Redeploying updated portal to Vercel...');
  execSync('npx.cmd vercel --prod --yes', { stdio: 'inherit' });
  console.log('🎉 Deploy complete! Your database connection is now live 24/7!\n');

} catch (err) {
  console.error('\n❌ Error during configuration and deploy:', err.message);
}
