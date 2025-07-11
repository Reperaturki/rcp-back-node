"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
router.get("/", 
/*
  #swagger.tags = ['Health']
  #swagger.summary = 'Test API connection'
  #swagger.description = 'If API is up and running returns 200OK'
  #swagger.responses[200] = {
    description: 'OK response',
  }
  */
(req, res) => {
    res.sendStatus(200);
});
exports.default = router;
