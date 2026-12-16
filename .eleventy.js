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

  // Appended to the stylesheet URL so each deploy gets a new URL: browsers and the
  // GitHub Pages cache (10 min) then never serve the old CSS with the new HTML
  eleventyConfig.addGlobalData("buildTime", () => Date.now());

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
