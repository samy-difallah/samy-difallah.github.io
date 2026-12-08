const fs = require("fs");
const path = require("path");

const siteDir = "./_site";
const languages = ["en", "fr"];

// Every article is a folder with an index.html in _site/<lang>/blog/.
function articleUrls(lang) {
  const blogDir = path.join(siteDir, lang, "blog");
  return fs
    .readdirSync(blogDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => fs.existsSync(path.join(blogDir, entry.name, "index.html")))
    .map((entry) => `/${lang}/blog/${entry.name}/`)
    .sort();
}

module.exports = {
  ci: {
    collect: {
      staticDistDir: siteDir,
      numberOfRuns: 1,
      url: [
        ...languages.map((lang) => `/${lang}/`),
        ...languages.map((lang) => `/${lang}/blog/`),
        ...languages.flatMap(articleUrls),
      ],
      settings: {
        skipAudits: ["robots-txt"],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 1 }],
        "categories:accessibility": ["error", { minScore: 1 }],
        "categories:best-practices": ["error", { minScore: 1 }],
        "categories:seo": ["error", { minScore: 1 }],
      },
    },
  },
};
