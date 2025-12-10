const axios = require('axios');
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const User = require('../models/User');
const Project = require('../models/Project');

console.log('\n============================');
console.log('✅ agent.js loaded');
console.log('============================\n');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const FALLBACK_GROQ_MODELS = [
  'llama-3.1-8b-instant',
  'llama-3.1-70b-versatile',
  'mixtral-8x7b-32768'
];

function resolveGroqModels() {
  const configured = (process.env.GROQ_MODEL || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const combined = [...configured, ...FALLBACK_GROQ_MODELS];
  return [...new Set(combined)];
}

console.log('🔑 Groq token present?', !!GROQ_API_KEY);

// -------------------------------
// File/type heuristics (unchanged)
// -------------------------------
async function analyzeFileWithAI(filePath, fileName) {
  try {
    const ext = path.extname(fileName || '').toLowerCase();
    const typeMap = {
      '.js': 'JavaScript', '.jsx': 'React', '.ts': 'TypeScript', '.tsx': 'React TypeScript',
      '.py': 'Python', '.java': 'Java', '.cpp': 'C++', '.c': 'C',
      '.html': 'HTML', '.css': 'CSS', '.json': 'JSON', '.md': 'Markdown',
      '.txt': 'Plain text', '.csv': 'CSV', '.xml': 'XML', '.yml': 'YAML', '.yaml': 'YAML'
    };
    const type = typeMap[ext] || (ext ? `${ext.toUpperCase().slice(1)}` : 'Unknown');
    const description = `Detected by file extension: ${type}`;
    return { type, description };
  } catch (e) {
    return { type: 'Unknown', description: 'Analysis failed' };
  }
}

// ----------------------------------------
// Build project context from zip (unchanged)
// ----------------------------------------
async function buildProjectContext(project) {
  const ctx = { techHints: [], readmeSnippet: '', fileList: [] };
  try {
    if (!project.archivePath || !fs.existsSync(project.archivePath)) return ctx;
    const originalName = project.archiveOriginalName || project.archivePath;
    const ext = path.extname(originalName).toLowerCase();
    const isZip = ext === '.zip';

    const extToTech = {
      '.js': 'JavaScript', '.jsx': 'React', '.ts': 'TypeScript', '.tsx': 'React (TS)',
      '.py': 'Python', '.java': 'Java', '.cpp': 'C++', '.c': 'C',
      '.rb': 'Ruby', '.go': 'Go', '.rs': 'Rust', '.php': 'PHP',
      '.html': 'HTML', '.css': 'CSS', '.json': 'JSON', '.md': 'Markdown',
      '.yml': 'YAML', '.yaml': 'YAML', '.xml': 'XML', '.sql': 'SQL'
    };

    if (isZip) {
      const zip = new AdmZip(project.archivePath);
      const entries = zip.getEntries();
      for (const entry of entries) {
        if (entry.isDirectory) continue;
        const name = entry.entryName.replace(/\\/g, '/');
        ctx.fileList.push(name);
        const e = path.extname(name).toLowerCase();
        if (extToTech[e]) ctx.techHints.push(extToTech[e]);

        const lower = name.toLowerCase();
        if (lower.endsWith('readme.md') || lower.endsWith('readme')) {
          try {
            const data = entry.getData().toString('utf8');
            ctx.readmeSnippet = data.trim().slice(0, 800);
          } catch (_) {}
        }
        if (lower.endsWith('package.json')) {
          try {
            const pkg = JSON.parse(entry.getData().toString('utf8'));
            const deps = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
            if (deps.length) ctx.techHints.push(...deps.slice(0, 15));
          } catch (_) {}
        }
        if (lower.endsWith('requirements.txt')) {
          try {
            const reqs = entry.getData().toString('utf8').split(/\r?\n/).filter(Boolean).slice(0, 20);
            ctx.techHints.push(...reqs);
          } catch (_) {}
        }
      }
    } else {
      const baseName = path.basename(originalName);
      ctx.fileList.push(baseName);
      const e = path.extname(baseName).toLowerCase();
      if (extToTech[e]) ctx.techHints.push(extToTech[e]);
      if (e === '.md') {
        try {
          const data = fs.readFileSync(project.archivePath, 'utf8');
          ctx.readmeSnippet = data.trim().slice(0, 800);
        } catch (_) {}
      }
    }

    ctx.techHints = Array.from(new Set(ctx.techHints)).slice(0, 25);
    ctx.fileList = Array.from(new Set(ctx.fileList)).slice(0, 30);
    return ctx;
  } catch (_) {
    return ctx;
  }
}

// ------------------------------------------------------
// Groq text-generation helper
// ------------------------------------------------------
async function generateWithGroq(prompt) {
  if (!GROQ_API_KEY) return null;

  const models = resolveGroqModels();

  console.log('\n============================');
  console.log('🚀 Groq generation start');
  console.log('Models to try:', models);
  console.log('============================\n');

  for (const model of models) {
    console.log(`\n⚡ Trying Groq model: ${model}`);
    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model,
          messages: [
            {
              role: 'system',
              content: 'You are a seasoned LinkedIn content strategist who writes concise, professional posts that drive engagement.'
            },
            { role: 'user', content: prompt }
          ],
          max_tokens: 280,
          temperature: 0.8,
          top_p: 0.9,
          presence_penalty: 0.2,
          frequency_penalty: 0.2
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const text = response.data?.choices?.[0]?.message?.content?.trim();
      if (text) {
        console.log('✅ Groq generated text (trimmed):', text.slice(0, 200), '...');
        return text;
      }

      console.log('⚠️ Groq returned empty content');
    } catch (err) {
      console.log('\n❌ Groq ERROR');
      console.log('Model:', model);
      console.log('Status:', err.response?.status);
      console.log('Data:', err.response?.data);
      console.log('Message:', err.message);
      console.log('❌ END Groq ERROR\n');

      const code = err.response?.data?.error?.code;
      if (code === 'model_decommissioned' || err.response?.status === 404) {
        console.log('⚠️ Model no longer available, trying next fallback...');
        continue;
      }
      if (err.response?.status === 429 || err.response?.status === 503) {
        console.log('⏳ Model busy, retrying after 2s...');
        await new Promise((res) => setTimeout(res, 2000));
        continue;
      }
    }
  }

  console.log('❌ All Groq models failed.');
  return null;
}

// ---------------------------------------------------------
// LinkedIn post generation (STRONG prompt + better models)
// ---------------------------------------------------------
async function generateLinkedInPostWithAI(project) {
  console.log('\n============================');
  console.log('📝 Generate LinkedIn post for:', project.name);
  console.log('============================');

  const tagsList = Array.isArray(project.tags)
    ? project.tags
    : String(project.tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const ctx = await buildProjectContext(project);

  // Strong, unified instruction to avoid verbatim repetition
  const prompt = `
You are a senior LinkedIn content strategist.

Write a completely new, professional LinkedIn post announcing a new portfolio project.

Rules:
- DO NOT repeat the user description verbatim.
- Rewrite and polish the idea in a fresh, high-engagement tone.
- 5–7 sentences total.
- No emojis.
- Also add the github repository link of the uploaded project.
- End with 4–6 relevant hashtags.

PROJECT DETAILS:
Name: ${project.name}
User Description: ${project.description || 'A new project'}
Detected Tech Stack: ${ctx.techHints.join(', ') || 'N/A'}
Key Files: ${ctx.fileList.slice(0,10).join(', ')}

Write ONLY the final LinkedIn post.
  `.trim();

  console.log('📄 PROMPT (trimmed):', prompt.slice(0, 400), '...');

  if (GROQ_API_KEY) {
    console.log('✅ Groq token detected — generating...');
    const text = await generateWithGroq(prompt);
    console.log('📦 Groq text (trimmed):', text ? text.slice(0, 200) : null);

    if (text) {
      const desc = (project.description || '').trim();
      if (desc && text.includes(desc.slice(0, Math.min(40, desc.length)))) {
        console.log('⚠️ Model echoed description — cleaning text');
        const cleaned = text.replace(desc, '').replace(/\n{3,}/g, '\n\n').trim();
        if (cleaned.length > 60) return cleaned.slice(0, 700);
      }
      return text.slice(0, 700);
    }
  } else {
    console.log('❌ No Groq token found — skipping AI generation');
  }

  console.log('⚠️ Using fallback LinkedIn text.');
  const base = `${project.name}: ${project.description || 'New project added.'}`.slice(0, 300);
  const tech = ctx.techHints.length ? ` Showcasing: ${ctx.techHints.join(', ').slice(0, 120)}` : '';
  const autoTags = (tagsList.length ? tagsList : ctx.techHints.slice(0, 6))
    .map((t) => `#${String(t).replace(/\s+/g, '')}`)
    .join(' ');
  return `${base}${tech ? ' |' + tech : ''}\n\n${autoTags}`.trim();
}

// -------------------------------------------
// GitHub create & upload (unchanged behavior)
// -------------------------------------------
async function createGitHubRepo(user, project) {
  const token = user.integrations?.githubToken;
  if (!token) throw new Error('GitHub token not found');
  
  const repoName = project.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const description = project.description || `Portfolio project: ${project.name}`;

  console.log('📦 Creating GitHub repo:', repoName);
  
  try {
    const createResp = await axios.post(
      'https://api.github.com/user/repos',
      { name: repoName, description, private: false, auto_init: true },
      { headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github.v3+json' } }
    );
    console.log('✅ Repo created:', createResp.data.full_name);
    return createResp.data;
  } catch (e) {
    if (e.response?.status === 422) {
      console.log('⚠️ Repo exists — fetching existing repo');
      const getResp = await axios.get(`https://api.github.com/repos/${user.integrations.githubUsername}/${repoName}`, {
        headers: { Authorization: `token ${token}` }
      });
      return getResp.data;
    }
    console.log('❌ GitHub create error:', e.response?.status, e.response?.data || e.message);
    throw e;
  }
}

async function uploadFilesToGitHub(user, project, repoFullName, branch) {
  const token = user.integrations?.githubToken;
  if (!token || !project.archivePath || !fs.existsSync(project.archivePath)) return;

  const archiveExt = path.extname(project.archiveOriginalName || project.archivePath).toLowerCase();
  const isZip = archiveExt === '.zip';
  const headers = { Authorization: `token ${token}`, Accept: 'application/vnd.github.v3+json' };

  const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');

  const typesFound = new Set();

  if (isZip) {
    const zip = new AdmZip(project.archivePath);
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (entry.isDirectory) continue;
      const content = entry.getData().toString('base64');
      const filePath = entry.entryName;
      const normalizedPath = filePath.replace(/\\/g, '/');
      const encodedPath = encodePath(normalizedPath);
      const url = `https://api.github.com/repos/${repoFullName}/contents/${encodedPath}`;

      try {
        const analysis = await analyzeFileWithAI(null, normalizedPath);
        if (analysis?.type) typesFound.add(analysis.type);
      } catch (_) {}

      try {
        await axios.put(
          url,
          {
            message: `Add ${normalizedPath} via Portfolio Agent`,
            content,
            branch
          },
          { headers }
        );
      } catch (e) {
        if (e.response?.status === 422) {
          try {
            const getResp = await axios.get(url, { params: { ref: branch }, headers });
            const sha = getResp.data?.sha;
            if (sha) {
              await axios.put(
                url,
                {
                  message: `Update ${normalizedPath} via Portfolio Agent`,
                  content,
                  branch,
                  sha
                },
                { headers }
              );
            }
          } catch (innerErr) {
            if (innerErr.response?.status && innerErr.response.status !== 404) throw innerErr;
          }
        } else {
          throw e;
        }
      }
    }
  } else {
    const buffer = fs.readFileSync(project.archivePath);
    const content = buffer.toString('base64');
    const baseName = path.basename(project.archiveOriginalName || project.archivePath);
    const normalizedPath = baseName.replace(/\\/g, '/');
    const encodedPath = encodePath(normalizedPath);
    const url = `https://api.github.com/repos/${repoFullName}/contents/${encodedPath}`;

    try {
      const analysis = await analyzeFileWithAI(project.archivePath, normalizedPath);
      if (analysis?.type) typesFound.add(analysis.type);
    } catch (_) {}

    try {
      await axios.put(
        url,
        {
          message: `Add ${normalizedPath} via Portfolio Agent`,
          content,
          branch
        },
        { headers }
      );
    } catch (e) {
      if (e.response?.status === 422) {
        try {
          const getResp = await axios.get(url, { params: { ref: branch }, headers });
          const sha = getResp.data?.sha;
          if (sha) {
            await axios.put(
              url,
              {
                message: `Update ${normalizedPath} via Portfolio Agent`,
                content,
                branch,
                sha
              },
              { headers }
            );
          }
        } catch (innerErr) {
          if (innerErr.response?.status && innerErr.response.status !== 404) throw innerErr;
        }
      } else {
        throw e;
      }
    }
  }

  if (typesFound.size > 0) {
    const newTags = Array.from(new Set([...(project.tags || []), ...Array.from(typesFound)]));
    try {
      await Project.findByIdAndUpdate(project._id, { $set: { tags: newTags } });
    } catch (_) {}
  }
}

async function pushToGitHub(user, project) {
  await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.github': 'uploading' } });
  try {
    const repo = await createGitHubRepo(user, project);
    const repoUrl = repo.html_url;
    const repoFullName = repo.full_name;
    const branch = repo.default_branch || 'main';
    await uploadFilesToGitHub(user, project, repoFullName, branch);
    await Project.findByIdAndUpdate(project._id, { 
      $set: { 
        'syncStatus.github': 'synced',
        repoUrl 
      } 
    });
    return { ok: true, message: 'GitHub sync completed', repoUrl };
  } catch (e) {
    await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.github': 'error' } });
    throw e;
  }
}

async function updatePortfolioSite(user, project) {
  await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.portfolio': 'queued' } });
  return { ok: true, message: 'Portfolio site update queued' };
}

// -----------------------------------------------------
// Draft LinkedIn post (uses improved generation above)
// -----------------------------------------------------
async function draftLinkedInPost(user, project) {
  await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.linkedin': 'generating' } });
  try {
    const draft = await generateLinkedInPostWithAI(project);
    await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.linkedin': 'drafted', linkedinDraft: draft } });
    return { ok: true, draft };
  } catch (e) {
    await Project.findByIdAndUpdate(project._id, { $set: { 'syncStatus.linkedin': 'error' } });
    throw e;
  }
}

// ---------------------------------
// Public API (unchanged signatures)
// ---------------------------------
module.exports = {
  async handleProjectCreated(project) {
    console.log('\n🚀 handleProjectCreated:', project?.name);
    const user = await User.findById(project.ownerId);
    if (!user) return;
    
    await Project.findByIdAndUpdate(project._id, { $set: { 
      'syncStatus.github': 'queued',
      'syncStatus.portfolio': 'queued',
      'syncStatus.linkedin': 'queued'
    } });
    
    try {
      await Promise.allSettled([
        pushToGitHub(user, project),
        updatePortfolioSite(user, project),
        draftLinkedInPost(user, project)
      ]);
    } catch (e) {
      console.error('❌ Agent error:', e);
    }
  },

  async handleSkillAdded(skill) {
    return { ok: true, skillId: skill._id };
  },

  async runDryRun({ userId }) {
    const user = await User.findById(userId);
    return { ok: true, userIntegrations: user?.integrations || {} };
  }
};
