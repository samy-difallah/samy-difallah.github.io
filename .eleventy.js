module.exports = function (eleventyConfig) {
  // Favicon for browsers and tools that request /favicon.ico directly
  eleventyConfig.addPassthroughCopy("favicon.ico");
  // Google Search Console ownership check: copied as is, and not rendered as a template
  // (which would also output googleca52e9b12bfefd25/index.html)
  eleventyConfig.addPassthroughCopy("googleca52e9b12bfefd25.html");
  eleventyConfig.ignores.add("googleca52e9b12bfefd25.html");

  return {
    dir: {
      input: ".",
      output: "_site",
    },
  };
};
