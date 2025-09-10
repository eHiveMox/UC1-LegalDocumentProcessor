# SharePoint Integration Setup

This document describes how to configure SharePoint integration for the Document Workflow Insight application.

## Current Configuration

The SharePoint integration is currently configured with the following details:

- **Client ID**: `db9ccc94-de43-4caf-b7ae-710251fc15a8`
- **Tenant ID**: `1a31a3ea-bdb4-4efc-ae8c-5ef4c5c813ef`
- **SharePoint Site**: `https://embeddedhive.sharepoint.com/sites/EdgeConnex`
- **Document Library**: `Shared Documents`

## How to Use

1. **Navigate to Upload Page**: Go to the Upload page in the application
2. **Select SharePoint Tab**: Click on the "SharePoint" tab to access SharePoint documents
3. **Authenticate**: Click "Connect to SharePoint" to authenticate with Microsoft
4. **Browse Documents**: Navigate folders and search for documents
5. **Select Files**: Use checkboxes to select files you want to import
6. **Import**: Fill in metadata and click "Import & Index" to process the documents

## Environment Variables (Optional)

For production deployments, you can override the default configuration using environment variables:

```bash
# .env file
VITE_SHAREPOINT_CLIENT_ID=your-client-id
VITE_SHAREPOINT_TENANT_ID=your-tenant-id
VITE_SHAREPOINT_SITE_URL=https://yourcompany.sharepoint.com/sites/yourteam
VITE_SHAREPOINT_DOCUMENT_LIBRARY=Shared Documents
VITE_SHAREPOINT_REDIRECT_URI=https://yourdomain.com
```

## Features

- ✅ **Authentication**: Secure Microsoft Graph authentication
- ✅ **Browse Folders**: Navigate SharePoint folder structure
- ✅ **Search Files**: Search for specific documents
- ✅ **Multi-Select**: Select multiple files for batch import
- ✅ **File Preview**: View file details (name, size, modified date)
- ✅ **Metadata Form**: Add document metadata before import
- ✅ **Integration**: Seamlessly integrated with existing upload workflow

## Security Notes

- Uses Microsoft Graph API with minimal required permissions
- Supports both silent and interactive authentication
- Session-based token storage
- No client secrets exposed in frontend code

## Troubleshooting

### Authentication Issues
- Ensure the app registration has the correct permissions
- Check that the redirect URI matches your application URL
- Verify tenant ID and client ID are correct

### File Access Issues
- Confirm the user has access to the SharePoint site
- Check that the document library name is correct
- Ensure the site URL is properly formatted

### Network Issues
- Check if Microsoft Graph API is accessible
- Verify firewall/proxy settings allow Microsoft Graph connections
