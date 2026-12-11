'use strict';

const dispatch = require('../../lib/merged-dispatch');

module.exports = {
  name: "tocolor",
  command: dispatch.getAliases("tocolor", true),
  category: "image",
  desc: "Recolor an image to a chosen color",
  usage: ".tocolor <color> | .tocolor list",
  run: dispatch.createFamilyRunner("tocolor", {
    usage: ".tocolor <color> | .tocolor list",
    label: "COLOR FILTERS",
  }),
};
