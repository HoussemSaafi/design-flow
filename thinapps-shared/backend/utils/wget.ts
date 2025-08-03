import { spawn } from 'child_process';

export function downloadFileWithWget(url: string, targetPath: string, timeout: number = 300000) {
    return new Promise((resolve, reject) => {
        const wget = spawn('wget', [url, '-q', '-O', targetPath]);
        const timer = setTimeout(() => {
            if (wget.exitCode !== null) {
                return;
            }
            wget.kill();
            reject(new Error(`Failed to download ${url} in ${timeout}ms`));
        }, timeout);
        wget.once('close', (code) => {
            clearTimeout(timer);
            if (code === 0) {
                resolve(targetPath);
            } else {
                reject(new Error(`Failed to download ${url} (${code})`));
            }
        });
        wget.once('error', (err) => {
            reject(err);
        });
    });
}