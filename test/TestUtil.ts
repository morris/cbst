import * as fs from 'node:fs';

export class TestUtil {
  static async readDirRecursive(dir: string) {
    const entries = await fs.promises.readdir(dir, {
      recursive: true,
    });

    entries.sort((a, b) => (a < b ? -1 : 1));

    return entries;
  }

  static async cleanDir(dir: string) {
    try {
      await fs.promises.rm(dir, { recursive: true });
    } catch (err) {
      if ((err as Error).message.match(/ENOENT/)) {
        // Already deleted
      } else {
        throw err;
      }
    }
  }
}
