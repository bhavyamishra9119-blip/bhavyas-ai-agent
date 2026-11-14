const fs = require('fs');
const path = require('path');

const agentsPath = path.join(__dirname, 'agents.json');
const metadataPath = path.join(__dirname, 'agents_metadata.json');
const promptsPath = path.join(__dirname, 'agents_prompts.json');

try {
  const agents = JSON.parse(fs.readFileSync(agentsPath, 'utf8'));
  console.log(`Loaded ${agents.length} agents from agents.json.`);

  // 1. Generate metadata
  const metadata = agents.map(agent => {
    const { prompt, ...meta } = agent;
    return meta;
  });

  // 2. Generate prompts dictionary
  const prompts = {};
  agents.forEach(agent => {
    prompts[agent.id] = agent.prompt;
  });

  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), 'utf8');
  console.log(`Saved metadata list to agents_metadata.json (${fs.statSync(metadataPath).size} bytes).`);

  fs.writeFileSync(promptsPath, JSON.stringify(prompts, null, 2), 'utf8');
  console.log(`Saved prompts map to agents_prompts.json (${fs.statSync(promptsPath).size} bytes).`);

  console.log('Optimization complete!');
} catch (err) {
  console.error('Error optimizing database:', err);
}
