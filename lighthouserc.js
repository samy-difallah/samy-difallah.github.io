const fs = require("fs");
const path = require("path");

const siteDir = "./_site";

// Every page is an index.html somewhere in _site: audit them all.
function pageUrls(dir = siteDir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return pageUrls(full);
      if (entry.name !== "index.html") return [];
      const relative = path.relative(siteDir, dir).split(path.sep).join("/");
      return [relative ? `/${relative}/` : "/"];
    })
    .sort();
}

module.exports = {
  ci: {
    collect: {
      staticDistDir: siteDir,
      numberOfRuns: 1,
      url: pageUrls(),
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
