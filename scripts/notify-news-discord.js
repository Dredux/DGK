#!/usr/bin/env node
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BEFORE = process.env.CI_COMMIT_BEFORE_SHA;
const AFTER = process.env.CI_COMMIT_SHA;
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL;
const MAKE_WEBHOOK = process.env.MAKE_WEBHOOK_URL;
const SITE_URL = process.env.SITE_URL || 'https://dgk-mc.pages.dev';

if (!WEBHOOK) {
  console.log('DISCORD_WEBHOOK_URL not set — skipping notification.');
  process.exit(0);
}

const EDITION_META = {
  netherite: { label: 'Netherite Edition', path: '/#news', color: 11032055 },
  iron: { label: 'Iron Edition', path: '/iron#news', color: 14431557 },
  emerald: { label: 'Emerald Edition', path: '/emerald#news', color: 1096065 },
  all: { label: 'Todas las Ediciones', path: '/#news', color: 3066993 }
};

function resolveEdition(fname, meta) {
  if (meta && meta.edition) return String(meta.edition).trim().toLowerCase();
  const norm = String(fname || '').replace(/^\/+/, '').toLowerCase();
  if (norm.startsWith('iron/')) return 'iron';
  if (norm.startsWith('emerald/')) return 'emerald';
  if (norm.startsWith('netherite/')) return 'netherite';
  return 'netherite';
}

async function postWebhook(url, payload, label) {
  if (!url) return;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    console.error(`Failed to post ${label}:`, res.status, await res.text());
    return;
  }

  console.log(`Posted ${label}`);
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
    // Handle renames (R100\told\tnew) as well as A/M
    const status = parts[0].trim();
    const filePath = status.startsWith('R') ? parts[2] : parts[1];
    return { status, path: filePath };
  });
}

(async () => {
  try {
    const changed = getChangedFiles(BEFORE, AFTER);
    const addedMd = changed
      .filter(c => c.status === 'A' && c.path && c.path.startsWith('news/') && c.path.endsWith('.md'))
      .map(c => c.path.replace(/^news\//, ''));
    const indexChanged = changed.find(c => c.path === 'news/index.json');

    let newFiles = new Set(addedMd);

    if (indexChanged) {
      const oldIndexRaw = run(`git show ${BEFORE}:news/index.json`);
      const newIndexRaw = run(`git show ${AFTER}:news/index.json`);
      const oldIndex = safeJSON(oldIndexRaw) || [];
      const newIndex = safeJSON(newIndexRaw) || [];
      // Compare by basename too so moving an old file into news/netherite/ doesn't re-notify
      const oldBasenames = new Set(oldIndex.map(e => path.basename(e.file || '')));
      for (const entry of newIndex) {
        if (!oldBasenames.has(path.basename(entry.file || ''))) {
          newFiles.add(entry.file);
        }
      }
    }

    const files = Array.from(newFiles);
    if (files.length === 0) {
      console.log('No new news files detected.');
      process.exit(0);
    }

    let indexRaw = '[]';
    try { indexRaw = fs.readFileSync('news/index.json', 'utf8'); } catch (e) { indexRaw = '[]'; }
    const index = safeJSON(indexRaw) || [];
    const indexMap = new Map(index.map(item => [item.file, item]));

    const embeds = [];
    for (const fname of files) {
      const newsPath = path.join('news', fname);
      if (!fs.existsSync(newsPath)) continue;

      const meta = indexMap.get(fname) || {};
      const edition = resolveEdition(fname, meta);
      const edInfo = EDITION_META[edition] || EDITION_META.netherite;
      const title = meta.title || path.basename(fname);
      const url = `${SITE_URL}${edInfo.path}`;
      const markdown = fs.readFileSync(newsPath, 'utf8').trim();

      if (MAKE_WEBHOOK) {
        await postWebhook(MAKE_WEBHOOK, {
          kind: 'news',
          edition,
          edition_label: edInfo.label,
          subject: title,
          title,
          date: meta.date || null,
          file: fname,
          url,
          site_url: SITE_URL,
          markdown,
          body_markdown: markdown,
          body_text: markdown
        }, `Make webhook for ${fname}`);
      } else {
        console.log(`MAKE_WEBHOOK_URL not set — skipping email for ${fname}`);
      }

      embeds.push({
        title: title,
        description: `📢 **DGK — ${edInfo.label}** · Consulta los detalles completos en la web.`,
        url: url,
        color: edInfo.color
      });
    }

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
