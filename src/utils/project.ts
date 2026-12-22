import fs from 'fs';
import path from 'path';

export function findPostmateRoot(startDir = process.cwd()): string {
    let current = startDir;

    while (true) {
        const candidate = path.join(current, '.postmate');

        if (fs.existsSync(candidate)) {
            return candidate;
        }

        const parent = path.dirname(current);
        if (parent === current) {
            throw new Error('No .postmate directory found');
        }

        current = parent;
    }
}
