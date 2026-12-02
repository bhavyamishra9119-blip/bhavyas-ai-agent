(function hydrateBhavyaEcosystemKeys() {
  if (typeof window === 'undefined' || window.__bhavyaKeysHydrated) return;
  window.__bhavyaKeysHydrated = true;
  fetch('https://bhavyas-ai-assistant.vercel.app/api/keys')
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(d) {
      if (!d || typeof d !== 'object') return;
      var map = {
        gemini: d.geminiKey, groq: d.groqKey, openrouter: d.openRouterKey,
        cohere: d.cohereKey, huggingface: d.huggingFaceKey, mistral: d.mistralKey,
        sambanova: d.sambaNovaKey, zenmux: d.zenMuxKey, nvidia: d.nvidiaKey,
        anthropic: d.anthropicKey, openai: d.openaiKey, deepseek: d.deepseekKey,
        github: d.githubKey
      };
      Object.keys(map).forEach(function(p) {
        var val = map[p];
        if (!val || typeof val !== 'string' || !val.trim()) return;
        try {
          if (!localStorage.getItem('bhavya_global_' + p + '_key')) localStorage.setItem('bhavya_global_' + p + '_key', val);
          if (!localStorage.getItem('bhavya_ai_' + p + '_key')) localStorage.setItem('bhavya_ai_' + p + '_key', val);
          if (!localStorage.getItem('bhavya_' + p + '_key')) localStorage.setItem('bhavya_' + p + '_key', val);
          if (!localStorage.getItem('tutor_' + p + '_key')) localStorage.setItem('tutor_' + p + '_key', val);
        } catch (e) {}
      });
    })
    .catch(function() {});
})();

// Omni-Palette removed.
