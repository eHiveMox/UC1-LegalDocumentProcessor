# Azure AI Document Intelligence Setup Guide

## Overview

This guide explains how to set up Azure AI Document Intelligence for processing documents in your Document Workflow Insight application.

## Prerequisites

- Azure subscription
- Access to Azure portal
- Sufficient permissions to create Azure resources

## Step 1: Create Azure AI Document Intelligence Resource

### Via Azure Portal

1. **Navigate to Azure Portal**
   - Go to [Azure Portal](https://portal.azure.com)
   - Sign in with your Azure account

2. **Create Resource**
   - Click "Create a resource"
   - Search for "Document Intelligence" or "Form Recognizer"
   - Select "Document Intelligence" from the results

3. **Configure Resource**
   - **Subscription**: Select your Azure subscription
   - **Resource Group**: Create new or select existing
   - **Region**: Choose a region close to your users (e.g., East US, West Europe)
   - **Name**: Enter a unique name (e.g., `doc-workflow-intelligence`)
   - **Pricing Tier**: 
     - **Free (F0)**: 500 pages/month, good for development
     - **Standard (S0)**: Pay-per-use, recommended for production

4. **Review and Create**
   - Review your settings
   - Click "Create"
   - Wait for deployment to complete

### Via Azure CLI (Alternative)

```bash
# Login to Azure
az login

# Create resource group (if needed)
az group create --name doc-workflow-rg --location eastus

# Create Document Intelligence resource
az cognitiveservices account create \
  --name doc-workflow-intelligence \
  --resource-group doc-workflow-rg \
  --kind FormRecognizer \
  --sku F0 \
  --location eastus
```

## Step 2: Get Your Credentials

1. **Navigate to Your Resource**
   - Go to your Document Intelligence resource in Azure Portal
   - Or use the direct link from the deployment notification

2. **Get Endpoint**
   - In the resource overview, copy the **Endpoint** URL
   - Format: `https://your-resource-name.cognitiveservices.azure.com/`

3. **Get API Key**
   - Go to "Keys and Endpoint" in the left sidebar
   - Copy **Key 1** or **Key 2** (either works)

## Step 3: Configure Your Application

### Option 1: Environment Variables (Recommended for Production)

Create a `.env` file in your project root:

```bash
# .env
VITE_AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT=https://your-resource-name.cognitiveservices.azure.com/
VITE_AZURE_DOCUMENT_INTELLIGENCE_KEY=your-api-key-here
```

### Option 2: Update Configuration File

Edit `src/config/sharepoint.ts` to include Document Intelligence config:

```typescript
// Add to your config
export const documentIntelligenceConfig = {
  endpoint: 'https://your-resource-name.cognitiveservices.azure.com/',
  apiKey: 'your-api-key-here'
};
```

## Step 4: Configuration Complete ✅

The Azure Document Intelligence has been configured with the following credentials:

### 🔑 **Configured Credentials:**

1. **Azure Document Intelligence Endpoint**
   - `https://legaldocprocess.cognitiveservices.azure.com/`

2. **Azure Document Intelligence API Key**
   - `your_document_intelligence_api_key_here`

### ✅ **Status**: Ready for Document Processing

### 📍 **Resource Details:**

- **Resource Name**: What you named your Document Intelligence resource
- **Resource Group**: The resource group containing your resource
- **Region**: The Azure region where you created the resource
- **Pricing Tier**: F0 (Free) or S0 (Standard)

## Step 5: Verification

Once configured, the application will:

1. ✅ Initialize the Document Intelligence client
2. ✅ Process selected SharePoint documents
3. ✅ Extract text and structured data
4. ✅ Display results in the Ingestion page

## Features Enabled

### Document Processing Pipeline:
- **Document Upload**: Files uploaded from SharePoint
- **OCR Processing**: Text extraction from images and scanned documents
- **Text Extraction**: Full document text content
- **Data Analysis**: Key-value pairs, tables, and entities
- **Completion**: Final processing and storage

### Extracted Data:
- **Full Text Content**: Complete document text
- **Key-Value Pairs**: Structured data extraction
- **Tables**: Tabular data with rows and columns
- **Metadata**: Page count, language detection, content type
- **Processing Metrics**: Duration, confidence scores, status

## Pricing Information

### Free Tier (F0):
- 500 pages per month
- Perfect for development and testing
- No additional costs

### Standard Tier (S0):
- Pay-per-use pricing
- $1.50 per 1,000 pages for prebuilt models
- Recommended for production workloads

## Security & Best Practices

1. **API Key Security**
   - Never commit API keys to version control
   - Use environment variables in production
   - Rotate keys regularly

2. **Network Security**
   - Consider using Azure Private Endpoints for production
   - Implement IP restrictions if needed

3. **Monitoring**
   - Enable Azure Monitor for tracking usage
   - Set up alerts for high usage or errors

## Troubleshooting

### Common Issues:

1. **Authentication Failed**
   - Verify endpoint URL format
   - Check API key validity
   - Ensure resource is not suspended

2. **Quota Exceeded**
   - Check Azure portal for usage metrics
   - Upgrade to Standard tier if needed

3. **Processing Errors**
   - Verify document format is supported
   - Check file size limits (100 MB max)
   - Ensure proper network connectivity

### Supported File Formats:
- PDF
- JPEG/JPG
- PNG
- BMP
- TIFF
- DOCX
- XLSX
- PPTX
- HTML

## Next Steps

After providing the credentials, you'll be able to:
1. Process documents from SharePoint
2. View extraction results in real-time
3. Monitor processing status and performance
4. Access extracted text and structured data
