/**
 * Generate multilingual index.html under dist/en, dist/zh-CN folder
 * So that we can optimize SEO for different languages in such manner:
 * - https://scenex.jina.ai/zh-CN
 * - https://scenex.jina.ai/en-US
 * - ...
 */
const path = require('path');
const fs = require('fs');

const defaultLanguage = 'en-US';

module.exports = ({ langDir }) => {
  let viteConfig;
  let originalHtml;

  return {
    name: 'vite-plugin-multilingual',
    configResolved(resolvedConfig) {
      viteConfig = resolvedConfig;
    },
    transformIndexHtml(html) {
      originalHtml = html;

      const lang = require(`./src/i18n/${defaultLanguage}/index.json`);

      return html
        .replace(/{{ SEO_TAG_LINE }}/g, `- ${lang['SEO_TAG_LINE']}`)
        .replace(/{{ PRODUCT_DESCRIPTION }}/g, lang['PRODUCT_DESCRIPTION']);
    },
    writeBundle(options, bundle) {
      const cwd = path.resolve(viteConfig.root, langDir);

      // fetch all dir name under cwd
      const dirs = fs.readdirSync(cwd, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

      // replace placeholder for index.html then copy them to each dist/${dir}
      const { outDir } = viteConfig.build;
      dirs.forEach(dir => {
        const destDir = path.join(outDir, dir);
        fs.mkdirSync(destDir, { recursive: true });

        const lang = require(`./src/i18n/${dir}/index.json`);
        const destFile = path.join(destDir, 'index.html');
        const html = originalHtml
          .replace(/{{ SEO_TAG_LINE }}/g, `- ${lang['SEO_TAG_LINE']}`)
          .replace(/{{ PRODUCT_DESCRIPTION }}/g, lang['PRODUCT_DESCRIPTION']);
        fs.writeFileSync(destFile, html)
      });


      fs.copyFileSync(path.join(outDir, `${defaultLanguage}/index.html`), path.join(outDir, 'index.html'));
    }
  }
}
