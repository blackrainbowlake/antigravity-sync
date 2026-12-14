import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from 'node:fs';
import { webdavError } from './webdav-client.mjs';

export function readWebdavLocalFile(path, limit) {
  const before = lstatSync(path, { throwIfNoEntry: false });
  if (!before) return null;
  if (!before.isFile() || before.isSymbolicLink()) throw webdavError('webdavLocal');
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = fstatSync(fd);
    const after = lstatSync(path);
    if (!stat.isFile() || !after.isFile() || [before, after].some(entry => entry.dev !== stat.dev || entry.ino !== stat.ino)) {
      throw webdavError('webdavLocal');
    }
    if (stat.size > limit) throw webdavError('webdavLimit');
    const buffer = Buffer.allocUnsafe(stat.size + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const count = readSync(fd, buffer, bytes, buffer.length - bytes, null);
      if (!count) break;
      bytes += count;
    }
    if (bytes !== stat.size) throw webdavError('webdavLocal');
    return buffer.subarray(0, bytes);
  } finally {
    closeSync(fd);
  }
}
