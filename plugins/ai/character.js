'use strict';

const dispatch = require('../../lib/merged-dispatch');

module.exports = {
  name: "character",
  command: dispatch.getAliases("character", true),
  category: "ai",
  desc: "Chat with an anime character AI persona",
  usage: ".character <name> <text> | .character list",
  run: dispatch.createFamilyRunner("character", {
    usage: ".character <name> <text> | .character list",
    label: "CHARACTER AI",
  }),
};
