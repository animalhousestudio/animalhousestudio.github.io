import { readdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const imageExt = new Set(['.webp', '.jpg', '.jpeg', '.png', '.avif']);
const videoExt = new Set(['.mp4', '.webm', '.mov']);
const playExt = new Set(['.mp3', '.m4a', '.ogg']);
const masterExt = new Set(['.wav', '.flac']);

async function filesIn(dir) {
  try {
    const names = await readdir(dir);
    const files = [];
    for (const name of names) {
      if (name.startsWith('.')) continue;
      const info = await stat(path.join(dir, name));
      if (info.isFile()) files.push(name);
    }
    return files.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  } catch {
    return [];
  }
}

function stem(name) {
  return name.replace(/\.[^.]+$/, '');
}

function isGalleryImage(name) {
  const lower = name.toLowerCase();
  if (!imageExt.has(path.extname(lower))) return false;
  if (lower.startsWith('hero.') || lower.startsWith('stageplan.')) return false;
  return true;
}

async function manifest(artistDir) {
  const [images, downloads, videos, audio] = await Promise.all([
    filesIn(path.join(artistDir, 'images')),
    filesIn(path.join(artistDir, 'files')),
    filesIn(path.join(artistDir, 'video')),
    filesIn(path.join(artistDir, 'audio')),
  ]);

  const downloadByStem = new Map();
  for (const name of downloads) {
    downloadByStem.set(stem(name).toLowerCase(), name);
  }

  const gallery = images.filter(isGalleryImage).map((name) => {
    const match = downloadByStem.get(stem(name).toLowerCase());
    return {
      src: `images/${name}`,
      download: match ? `files/${match}` : null,
      label: stem(name),
    };
  });

  const clips = videos
    .filter((name) => videoExt.has(path.extname(name).toLowerCase()))
    .map((name) => ({ src: `video/${name}`, label: stem(name) }));

  const grouped = new Map();
  for (const name of audio) {
    const ext = path.extname(name).toLowerCase();
    if (!playExt.has(ext) && !masterExt.has(ext)) continue;
    const key = stem(name);
    if (!grouped.has(key)) grouped.set(key, { title: key, play: null, download: null });
    const track = grouped.get(key);
    const rel = `audio/${name}`;
    if (playExt.has(ext)) track.play = rel;
    if (masterExt.has(ext)) {
      track.download = rel;
      if (!track.play) track.play = rel;
    }
  }

  const tracks = [...grouped.values()]
    .filter((track) => track.play)
    .map((track) => ({
      title: track.title,
      play: track.play,
      download: track.download && track.download !== track.play ? track.download : null,
    }));

  return { gallery, videos: clips, tracks };
}

const entries = await readdir(root, { withFileTypes: true });
for (const entry of entries) {
  if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
  const artistDir = path.join(root, entry.name);
  try {
    await stat(path.join(artistDir, 'artist.md'));
  } catch {
    continue;
  }
  const data = await manifest(artistDir);
  await writeFile(path.join(artistDir, 'media.json'), `${JSON.stringify(data, null, 2)}\n`);
  console.log(
    `${entry.name}: ${data.gallery.length} photos, ${data.videos.length} videos, ${data.tracks.length} tracks`,
  );
}
