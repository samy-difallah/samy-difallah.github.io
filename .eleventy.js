const icons = require("./_data/icons.js");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("js");
  // Favicon for browsers and tools that request /favicon.ico directly
  eleventyConfig.addPassthroughCopy("favicon.ico");
  // Google Search Console ownership check: copied as is, and not rendered as a template
  // (which would also output googleca52e9b12bfefd25/index.html)
  eleventyConfig.addPassthroughCopy("googleca52e9b12bfefd25.html");
  eleventyConfig.ignores.add("googleca52e9b12bfefd25.html");
  // Public PGP key for encrypted security reports, linked from security.txt (Encryption:)
  eleventyConfig.addPassthroughCopy("pgp-key.txt");

  // Appended to the stylesheet URL so each deploy gets a new URL: browsers and the
  // GitHub Pages cache (10 min) then never serve the old CSS with the new HTML
  eleventyConfig.addGlobalData("buildTime", () => Date.now());

  // Shown in the footer's copyright line
  eleventyConfig.addGlobalData("currentYear", () => new Date().getFullYear());

  // security.txt must say when it stops being valid (RFC 9116 advises less than a year
  // ahead); counting from the build date renews it with each deploy
  eleventyConfig.addGlobalData("securityTxtExpires", () => {
    const expires = new Date();
    expires.setUTCDate(expires.getUTCDate() + 360);
    expires.setUTCHours(0, 0, 0, 0);
    return expires.toISOString().replace(".000Z", "Z");
  });

  // Inline SVG icon, sized like a Font Awesome glyph: 1em tall, colored by currentColor
  eleventyConfig.addShortcode("icon", function (name) {
    const icon = icons[name];
    if (!icon) {
      throw new Error(`Unknown icon: ${name}`);
    }
    const height = icon.height || 512;
    const width = +(icon.width / height).toFixed(4);
    return `<svg class="icon" viewBox="0 0 ${icon.width} ${height}" width="${width}em" height="1em" fill="currentColor" aria-hidden="true" focusable="false"><path d="${icon.path}"/></svg>`;
  });

  // The same page in the other language: "/en/blog/sbom/" -> "/fr/blog/sbom/".
  // The root "/" maps to "/en/" and "/fr/"
  eleventyConfig.addFilter("otherLangUrl", (url, otherLang) => `/${otherLang}/${url.split("/").slice(2).join("/")}`);

  return {
    dir: {
      input: ".",
      output: "_site",
    },
  };
};
