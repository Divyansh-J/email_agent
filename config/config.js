const path = require('path');

module.exports = {
  // Server configuration
  port: process.env.PORT || 3000,
  
  // Email output directory
  emailOutputDir: process.env.EMAIL_OUTPUT_DIR || path.join(__dirname, '..', 'generated-emails'),
  
  // Gemini AI configuration
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS) || 2000,
    temperature: parseFloat(process.env.GEMINI_TEMPERATURE) || 0.7
  },
  
  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    logDir: process.env.LOG_DIR || path.join(__dirname, '..', 'logs')
  },
  
  // Request limits
  limits: {
    requestSizeLimit: process.env.REQUEST_SIZE_LIMIT || '10mb',
    requestTimeout: parseInt(process.env.REQUEST_TIMEOUT) || 30000
  },
  
  // Email generation settings
  email: {
    includeTimestamp: process.env.INCLUDE_TIMESTAMP !== 'false',
    includeRequestId: process.env.INCLUDE_REQUEST_ID !== 'false',
    format: process.env.EMAIL_FORMAT || 'plain'
  }
};