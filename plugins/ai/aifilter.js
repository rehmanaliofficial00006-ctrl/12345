'use strict';

const dispatch = require('../../lib/merged-dispatch');

module.exports = {
  name: "aifilter",
  command: dispatch.getAliases("aifilter", true),
  category: "ai",
  desc: "Apply AI style filters to an image",
  usage: ".aifilter <style> | .aifilter list",
  run: dispatch.createFamilyRunner("aifilter", {
    usage: ".aifilter <style> | .aifilter list",
    label: "AI FILTERS",
  }),
};
