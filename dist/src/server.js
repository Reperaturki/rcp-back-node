"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const logger_1 = require("./config/logger");
const PORT = process.env.PORT || 4050;
app_1.default.listen(Number(PORT), () => {
    logger_1.logger.info(`Server running on port ${PORT}`);
});
