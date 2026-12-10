import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { uploadDir } from '../config/paths.js';
import { HttpError } from '../utils/http.js';

const types = {
  'image/jpeg': { ext: 'jpg', valid: (bytes) => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) },
  'image/png': { ext: 'png', valid: (bytes) => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) },
  'image/webp': { ext: 'webp', valid: (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' },
};

export async function uploadImage(req, res) {
  const type = types[req.get('content-type')];
  if (!type || !Buffer.isBuffer(req.body) || !type.valid(req.body)) {
    throw new HttpError(400, 'Select a valid JPG, PNG or WebP image.');
  }
  const filename = `${randomUUID()}.${type.ext}`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), req.body, { flag: 'wx' });
  if (req.query.purpose === 'organization-logo') {
    req.organization.logo = `/uploads/${filename}`;
    await req.organization.save();
  }
  res.status(201).json({ url: `/uploads/${filename}` });
}
