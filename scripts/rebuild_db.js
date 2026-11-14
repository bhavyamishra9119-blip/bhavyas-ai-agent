const fs = require('fs');
const path = require('path');

function rebuildDatabase() {
  try {
    const skillsDir = 'C:\\Users\\bhavy\\.gemini\\config\\skills';
    const portalDir = __dirname;

    if (!fs.existsSync(skillsDir)) {
      console.log(`Skills directory does not exist: ${skillsDir}`);
      return;
    }

    const folders = fs.readdirSync(skillsDir);
    const agents = [];

    folders.forEach(folder => {
      const folderPath = path.join(skillsDir, folder);
      if (!fs.statSync(folderPath).isDirectory()) return;
      
      const skillMdPath = path.join(folderPath, 'SKILL.md');
      if (!fs.existsSync(skillMdPath)) return;
      
      const content = fs.readFileSync(skillMdPath, 'utf8');
      
      const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!match) return;
      
      const yamlStr = match[1];
      const body = content.slice(match[0].length).trim();
      
      const getValue = (key) => {
        const keyMatch = yamlStr.match(new RegExp(`${key}:\\s*(.+)`));
        if (keyMatch) {
          return keyMatch[1].trim().replace(/^['"]|['"]$/g, '');
        }
        return null;
      };
      
      const name = getValue('name');
      const description = getValue('description');
      const colorVal = getValue('color') || 'blue';
      const emoji = getValue('emoji') || '🤖';
      const vibe = getValue('vibe') || 'AI Agent Specialist';
      
      const colorMap = {
        'blue': '#3b82f6',
        'purple': '#8b5cf6',
        'green': '#10b981',
        'orange': '#f59e0b',
        'red': '#ef4444',
        'pink': '#ec4899',
        'indigo': '#6366f1',
        'teal': '#14b8a6',
        'yellow': '#eab308'
      };
      const color = colorMap[colorVal.toLowerCase()] || colorVal;
      
      let rawCategory = 'General';
      const hyphenIdx = folder.indexOf('-');
      if (hyphenIdx !== -1) {
        rawCategory = folder.slice(0, hyphenIdx);
      } else {
        rawCategory = folder;
      }
      
      const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
      
      agents.push({
        id: folder,
        name: name,
        description: description,
        category: category,
        color: color,
        emoji: emoji,
        vibe: vibe,
        prompt: body
      });
    });

    fs.writeFileSync(path.join(portalDir, 'agents.json'), JSON.stringify(agents, null, 2), 'utf8');
    
    const metadata = agents.map(agent => {
      const { prompt, ...meta } = agent;
      return meta;
    });

    const prompts = {};
    agents.forEach(agent => {
      prompts[agent.id] = agent.prompt;
    });

    fs.writeFileSync(path.join(portalDir, 'agents_metadata.json'), JSON.stringify(metadata, null, 2), 'utf8');
    fs.writeFileSync(path.join(portalDir, 'agents_prompts.json'), JSON.stringify(prompts, null, 2), 'utf8');
    console.log('Database successfully compiled and optimized!');
  } catch (err) {
    console.error('Error rebuilding database:', err);
  }
}

rebuildDatabase();
