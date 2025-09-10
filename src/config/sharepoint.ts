// SharePoint Configuration
// TODO: Move sensitive credentials to environment variables in production

export const sharePointConfig = {
  // Microsoft Entra (Azure AD) App Registration Details
  clientId: import.meta.env.VITE_SHAREPOINT_CLIENT_ID || 'db9ccc94-de43-4caf-b7ae-710251fc15a8',
  tenantId: import.meta.env.VITE_SHAREPOINT_TENANT_ID || '1a31a3ea-bdb4-4efc-ae8c-5ef4c5c813ef',
  
  // SharePoint Site Configuration
  siteUrl: import.meta.env.VITE_SHAREPOINT_SITE_URL || 'https://embeddedhive.sharepoint.com/sites/EdgeConnex',
  documentLibrary: import.meta.env.VITE_SHAREPOINT_DOCUMENT_LIBRARY || 'Shared Documents',
  
  // Authentication Settings
  scopes: [
    'https://graph.microsoft.com/Sites.Read.All',
    'https://graph.microsoft.com/Files.Read.All'
  ],
  
  // Cache Settings
  cacheLocation: 'sessionStorage' as const,
  
  // Development vs Production
  isDevelopment: import.meta.env.DEV,
  
  // Redirect URIs - Must exactly match Azure AD app registration
  redirectUri: import.meta.env.VITE_SHAREPOINT_REDIRECT_URI || `${window.location.origin}/`,
};

// Validation
export const validateSharePointConfig = (): string[] => {
  const errors: string[] = [];
  
  if (!sharePointConfig.clientId) {
    errors.push('SharePoint Client ID is required');
  }
  
  if (!sharePointConfig.tenantId) {
    errors.push('SharePoint Tenant ID is required');
  }
  
  if (!sharePointConfig.siteUrl) {
    errors.push('SharePoint Site URL is required');
  }
  
  return errors;
};

// Azure Document Intelligence Configuration
export const documentIntelligenceConfig = {
  endpoint: import.meta.env.VITE_AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT || 'https://your-resource.cognitiveservices.azure.com/',
  apiKey: import.meta.env.VITE_AZURE_DOCUMENT_INTELLIGENCE_KEY || 'your_azure_document_intelligence_api_key',
};

export default sharePointConfig;
