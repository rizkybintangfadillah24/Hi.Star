import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const collections = ['projects', 'publications', 'ic2ie', 'practice', 'experience', 'achievements', 'competencies', 'courses', 'contacts'];
const proofCollections = new Set(['competencies', 'courses', 'ic2ie']);
const publicRoot = '/bukti/';
const proofPath = /^\/bukti\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9._-]*\.(pdf|webp|png|jpe?g)$/i;

/** @param {unknown} value */
function isPublicUrl(value) {
  if (typeof value !== 'string' || value.trim() !== value) return false;
  try {
    const link = new URL(value);
    return /^https?:\/\//i.test(value) && !!link.hostname && !link.username && !link.password;
  } catch {
    return false;
  }
}

/** @param {unknown} value */
function isDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value) || value.startsWith('0000')) return false;
  const full = value + (value.length === 4 ? '-01-01' : value.length === 7 ? '-01' : '');
  const date = new Date(full + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === full;
}

/** @param {unknown} value */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {URL} root Astro project root, including its trailing slash. */
export function validateContent(root) {
  const errors = [];
  const ids = new Map();
  const assets = new Set();
  const courseDocuments = new Set();

  /** @param {unknown} value @param {string} label @param {boolean} thumbnail */
  function checkProof(value, label, thumbnail) {
    if (typeof value !== 'string' || !proofPath.test(value) || (thumbnail && /\.pdf$/i.test(value))) {
      errors.push(label + ' harus menunjuk ke gambar' + (thumbnail ? '' : ' atau PDF') + ' di /bukti/.');
      return;
    }
    let path = new URL('public/', root);
    const parts = value.slice(1).split('/');
    for (const [index, part] of parts.entries()) {
      const last = index === parts.length - 1;
      path = new URL(part + (last ? '' : '/'), path);
      if (!existsSync(path)) {
        errors.push(label + ' merujuk berkas yang tidak ditemukan (' + value + ').');
        return;
      }
      const status = lstatSync(fileURLToPath(path).replace(/[\\/]$/, ''));
      if (status.isSymbolicLink() || (last ? !status.isFile() : !status.isDirectory())) {
        errors.push(label + ' harus memakai berkas lokal biasa (' + value + ').');
        return;
      }
    }
    assets.add(value);
  }

  for (const collection of collections) {
    const file = 'src/data/' + collection + '.json';
    let rows;
    try {
      rows = JSON.parse(readFileSync(new URL(file, root), 'utf8'));
    } catch (error) {
      errors.push(file + ' tidak dapat dibaca sebagai JSON (' + String(error) + ').');
      continue;
    }
    if (!Array.isArray(rows)) {
      errors.push(file + ' harus berisi daftar entri.');
      continue;
    }

    for (const [index, row] of rows.entries()) {
      const label = file + '[' + (index + 1) + ']';
      if (!isObject(row)) {
        errors.push(label + ' harus berupa objek.');
        continue;
      }
      const { id, title, provider, date, endDate, description, url, certificate } = row;
      const entry = typeof id === 'string' ? label + ' (' + id + ')' : label;
      if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
        errors.push(entry + '.id harus berupa slug huruf kecil atau angka.');
      } else if (ids.has(id)) {
        errors.push(entry + '.id duplikat dengan ' + ids.get(id) + '.');
      } else {
        ids.set(id, entry);
      }
      if (typeof title !== 'string' || !title.trim()) errors.push(entry + '.title wajib diisi.');
      if ((provider !== undefined || proofCollections.has(collection)) && (typeof provider !== 'string' || !provider.trim())) {
        errors.push(entry + '.provider wajib berisi nama penerbit atau penyelenggara.');
      }
      if ((date !== undefined || proofCollections.has(collection)) && !isDate(date)) {
        errors.push(entry + '.date harus YYYY, YYYY-MM, YYYY-MM-DD, atau null.');
      }
      if (endDate !== undefined && (!isDate(endDate) || (typeof date === 'string' && typeof endDate === 'string' && endDate < date))) {
        errors.push(entry + '.endDate harus berupa tanggal yang valid dan setara atau setelah date.');
      }
      if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
        errors.push(entry + '.description harus berupa teks.');
      }
      if (url !== undefined && !isPublicUrl(url)) errors.push(entry + '.url harus berupa URL HTTP(S) publik yang valid.');
      if (proofCollections.has(collection) || certificate !== undefined) {
        if (certificate === null) {
          if (collection === 'ic2ie') errors.push(entry + '.certificate wajib tersedia untuk galeri.');
          continue;
        }
        if (!isObject(certificate) || certificate.status !== 'public') {
          errors.push(entry + '.certificate harus menggunakan bukti berstatus public.');
          continue;
        }
        checkProof(certificate.document, entry + '.certificate.document', false);
        if (collection === 'courses') {
          if (courseDocuments.has(certificate.document)) errors.push(entry + '.certificate.document sudah digunakan kursus lain.');
          courseDocuments.add(certificate.document);
        }
        if (proofCollections.has(collection) || certificate.thumbnail !== undefined) {
          checkProof(certificate.thumbnail, entry + '.certificate.thumbnail', true);
        }
      }
    }
  }

  /** @param {URL} directory @param {string} prefix */
  function scanProofs(directory, prefix) {
    if (!existsSync(directory)) return;
    if (!lstatSync(fileURLToPath(directory).replace(/[\\/]$/, '')).isDirectory()) {
      errors.push(prefix + ' harus berupa direktori biasa.');
      return;
    }
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (entry.isDirectory()) {
        scanProofs(new URL(encodeURIComponent(entry.name) + '/', directory), path + '/');
      } else if (!entry.isFile() || !assets.has(path)) {
        errors.push(path + ' belum terdaftar sebagai bukti publik. Pindahkan ke luar public/.');
      }
    }
  }

  scanProofs(new URL('public/bukti/', root), publicRoot);
  if (errors.length) throw new Error('Data portofolio tidak valid:\n- ' + errors.join('\n- '));
}
