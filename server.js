const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
require('dotenv').config();

const logger = require('./utils/logger');
const emailGenerator = require('./services/emailGenerator');
const config = require('./config/config');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'olam-mcp-server'
  });
});

// Main endpoint for processing Terraform apply results
app.post('/process-terraform-result', async (req, res) => {
  const requestId = uuidv4();
  const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss');
  
  try {
    logger.info(`Processing request ${requestId} - Terraform apply result received`);
    
    const { terragrunt_apply_result } = req.body;
    
    if (!terragrunt_apply_result) {
      return res.status(400).json({
        error: 'Missing terragrunt_apply_result in request body',
        requestId
      });
    }
    
    // Generate email content using LLM
    logger.info(`Generating email content for request ${requestId}`);
    const emailContent = await emailGenerator.generateEmailFromTerraformResult(terragrunt_apply_result);
    
    // Save email content to file
    const filename = `terraform-report-${timestamp}-${requestId}.txt`;
    const filepath = path.join(config.emailOutputDir, filename);
    
    await fs.mkdir(config.emailOutputDir, { recursive: true });
    await fs.writeFile(filepath, emailContent, 'utf8');
    
    logger.info(`Email content saved to ${filepath} for request ${requestId}`);
    
    res.status(200).json({
      success: true,
      message: 'Terraform result processed successfully',
      requestId,
      filename,
      filepath,
      timestamp
    });
    
  } catch (error) {
    logger.error(`Error processing request ${requestId}: ${error.message}`, error);
    
    res.status(500).json({
      error: 'Internal server error while processing Terraform result',
      requestId,
      message: error.message
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Olam MCP Server started on port ${PORT}`);
  logger.info(`Health check available at: http://localhost:${PORT}/health`);
  logger.info(`Terraform endpoint available at: http://localhost:${PORT}/process-terraform-result`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;