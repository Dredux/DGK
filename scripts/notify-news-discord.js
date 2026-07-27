#!/usr/bin/env node
const { execSync } = require('child_process');
const fs = require('fs');

const BEFORE = process.env.CI_COMMIT_BEFORE_SHA;
const AFTER = process.env.CI_COMMIT_SHA;
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL;
const SITE_URL = process.env.SITE_URL || 'https://dgk.he4d.net';
const PROJECT_URL = process.env.CI_PROJECT_URL || null;

if (!WEBHOOK) {
  console.log('DISCORD_WEBHOOK_URL not set — skipping notification.');
  process.exit(0);
}

function run(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8' }).trim();
  } catch (e) {
    return '';
  }
}

function safeJSON(input) {
  try { return JSON.parse(input); } catch (e) { return null; }
}

function getChangedFiles(before, after) {
  if (!before || !after) return [];
  const diff = run(`git diff --name-status ${before} ${after}`);
  if (!diff) return [];
  return diff.split('\n').map(line => {
    const parts = line.split('\t');
    return { status: parts[0].trim(), path: parts[1] };
  });
}

function extractFirstParagraph(md) {
  if (!md) return '';
  // Remove frontmatter
  md = md.replace(/^---[\s\S]*?---\n/, '');
  // Remove code blocks
  md = md.replace(/```[\s\S]*?```/g, '');
  // Remove headings
  md = md.replace(/^#+\s*/gm, '');
  // Split into paragraphs
  const parts = md.split(/\n{2,}/).map(p => p.replace(/\n/g, ' ').trim()).filter(Boolean);
  if (parts.length === 0) return '';
  let p = parts[0];
  if (p.length > 250) p = p.slice(0, 247) + '...';
  return p;
}

(async () => {
  try {
    const changed = getChangedFiles(BEFORE, AFTER);
    const addedMd = changed.filter(c => c.status === 'A' && c.path && c.path.startsWith('news/') && c.path.endsWith('.md')).map(c => c.path.replace('news/', ''));
    const indexChanged = changed.find(c => c.path === 'news/index.json');

    let newFiles = new Set(addedMd);

    if (indexChanged) {
      // Try to get old and new index.json via git
      const oldIndexRaw = run(`git show ${BEFORE}:news/index.json`);
      const newIndexRaw = run(`git show ${AFTER}:news/index.json`);
      const oldIndex = safeJSON(oldIndexRaw) || [];
      const newIndex = safeJSON(newIndexRaw) || [];
      const oldFiles = new Set(oldIndex.map(e => e.file));
      for (const entry of newIndex) {
        if (!oldFiles.has(entry.file)) newFiles.add(entry.file);
      }
    }

    const files = Array.from(newFiles);
    if (files.length === 0) {
      console.log('No new news files detected.');
      process.exit(0);
    }

    // Read current index.json to get metadata
    let indexRaw = '{}';
    try { indexRaw = fs.readFileSync('news/index.json', 'utf8'); } catch (e) { indexRaw = '{}'; }
    const index = safeJSON(indexRaw) || [];
    const indexMap = new Map(index.map(item => [item.file, item]));

    const embeds = [];
    for (const fname of files) {
      const path = `news/${fname}`;
      let md = '';
      try { md = fs.readFileSync(path, 'utf8'); } catch (e) { md = ''; }
      const excerpt = extractFirstParagraph(md) || '';
      const meta = indexMap.get(fname) || {};
      const title = meta.title || fname;
      const date = meta.date || null;
      let url = SITE_URL;
      if (PROJECT_URL && AFTER) {
        url = `${PROJECT_URL}/-/raw/${AFTER}/news/${fname}`;
      }
      const embed = {
        title,
        description: excerpt || 'Ver noticia completa en el repositorio.',
        url,
        timestamp: date ? new Date(date).toISOString() : undefined
      };
      embeds.push(embed);
    }

    // Discord limits 10 embeds per message
    const chunks = [];
    for (let i = 0; i < embeds.length; i += 10) chunks.push(embeds.slice(i, i + 10));

    for (const chunk of chunks) {
      const payload = { embeds: chunk };
      const res = await fetch(WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        console.error('Failed to post to Discord:', res.status, await res.text());
      } else {
        console.log('Posted notification to Discord (embeds:', chunk.length, ')');
      }
    }

    process.exit(0);
  } catch (err) {
    console.error('notify-news-discord error:', err);
    process.exit(1);
  }
})();
