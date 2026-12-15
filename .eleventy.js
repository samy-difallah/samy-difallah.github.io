module.exports = function (eleventyConfig) {
  // Favicon for browsers and tools that request /favicon.ico directly
  eleventyConfig.addPassthroughCopy("favicon.ico");

  return {
    dir: {
      input: ".",
      output: "_site",
    },
  };
};
