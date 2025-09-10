import { Client } from '@microsoft/microsoft-graph-client';
import { PublicClientApplication, Configuration, AuthenticationResult } from '@azure/msal-browser';
import sharePointConfig from '@/config/sharepoint';

export interface SharePointFile {
  id: string;
  name: string;
  size: number;
  webUrl: string;
  downloadUrl: string;
  lastModified: string;
  createdBy: string;
  fileExtension: string;
  mimeType: string;
  folder?: boolean;
}

export interface SharePointFolder {
  id: string;
  name: string;
  webUrl: string;
  childCount: number;
  parentPath: string;
}

class SharePointService {
  private graphClient: Client | null = null;
  private msalInstance: PublicClientApplication | null = null;
  private isInitialized = false;

  // SharePoint configuration from config file
  private readonly config = sharePointConfig;

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    const msalConfig: Configuration = {
      auth: {
        clientId: this.config.clientId,
        authority: `https://login.microsoftonline.com/${this.config.tenantId}`,
        redirectUri: this.config.redirectUri,
        navigateToLoginRequestUrl: false, // Prevent automatic navigation
      },
      cache: {
        cacheLocation: this.config.cacheLocation,
        storeAuthStateInCookie: false,
      },
      system: {
        allowNativeBroker: false, // Disable WAM Broker
        loggerOptions: {
          loggerCallback: (level, message, containsPii) => {
            if (containsPii) return;
            console.log(`MSAL [${level}]: ${message}`);
          },
          piiLoggingEnabled: false,
          logLevel: this.config.isDevelopment ? 3 : 1, // Verbose in dev, Error in prod
        },
      },
    };

    this.msalInstance = new PublicClientApplication(msalConfig);
    await this.msalInstance.initialize();
    
    // Handle redirect promise to process authentication responses
    try {
      await this.msalInstance.handleRedirectPromise();
    } catch (error) {
      console.warn('Failed to handle redirect promise:', error);
      // Don't throw here as this might be expected in some cases
    }
    
    this.isInitialized = true;
  }

  async authenticate(): Promise<boolean> {
    try {
      await this.initialize();
      
      if (!this.msalInstance) {
        throw new Error('MSAL instance not initialized');
      }

      const loginRequest = {
        scopes: this.config.scopes,
        prompt: 'select_account' as const, // Force account selection
      };

      let result: AuthenticationResult | null = null;

      // First, check if there's already a redirect response
      const redirectResponse = await this.msalInstance.handleRedirectPromise();
      if (redirectResponse) {
        result = redirectResponse;
        console.log('Authentication completed via redirect');
      }

      // If no redirect response, try silent authentication
      if (!result) {
        try {
          const accounts = this.msalInstance.getAllAccounts();
          if (accounts.length > 0) {
            const silentRequest = {
              scopes: this.config.scopes,
              account: accounts[0],
            };
            result = await this.msalInstance.acquireTokenSilent(silentRequest);
            console.log('Authentication completed silently');
          }
        } catch (silentError) {
          console.log('Silent authentication failed, will use popup:', silentError);
        }
      }

      // If still no result, use popup authentication
      if (!result) {
        try {
          result = await this.msalInstance.acquireTokenPopup(loginRequest);
          console.log('Authentication completed via popup');
        } catch (popupError) {
          console.error('Popup authentication failed:', popupError);
          // Try redirect as fallback
          await this.msalInstance.acquireTokenRedirect(loginRequest);
          return false; // Will complete on page reload
        }
      }

      if (result) {
        // Initialize Graph client with the access token
        this.graphClient = Client.init({
          authProvider: (done) => {
            done(null, result!.accessToken);
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      console.error('Authentication failed:', error);
      return false;
    }
  }

  async getSiteId(): Promise<string> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      // Extract site info from URL
      const siteUrl = new URL(this.config.siteUrl);
      const hostname = siteUrl.hostname;
      const sitePath = siteUrl.pathname;

      const site = await this.graphClient
        .api(`/sites/${hostname}:${sitePath}`)
        .get();

      return site.id;
    } catch (error) {
      console.error('Failed to get site ID:', error);
      throw error;
    }
  }

  async getDocumentLibraryId(siteId: string): Promise<string> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      const lists = await this.graphClient
        .api(`/sites/${siteId}/lists`)
        .filter(`displayName eq '${this.config.documentLibrary}'`)
        .get();

      if (lists.value.length === 0) {
        throw new Error(`Document library '${this.config.documentLibrary}' not found`);
      }

      return lists.value[0].id;
    } catch (error) {
      console.error('Failed to get document library ID:', error);
      throw error;
    }
  }

  async getFiles(folderPath: string = ''): Promise<SharePointFile[]> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      const siteId = await this.getSiteId();
      
      let apiPath = `/sites/${siteId}/drive/root/children`;
      if (folderPath) {
        apiPath = `/sites/${siteId}/drive/root:/${folderPath}:/children`;
      }

      const response = await this.graphClient
        .api(apiPath)
        .select('id,name,size,webUrl,lastModifiedDateTime,createdBy,file,folder,@microsoft.graph.downloadUrl')
        .get();

      return response.value.map((item: any) => ({
        id: item.id,
        name: item.name,
        size: item.size || 0,
        webUrl: item.webUrl,
        downloadUrl: item['@microsoft.graph.downloadUrl'] || '',
        lastModified: item.lastModifiedDateTime,
        createdBy: item.createdBy?.user?.displayName || 'Unknown',
        fileExtension: item.file?.hashes ? item.name.split('.').pop() || '' : '',
        mimeType: item.file?.mimeType || '',
        folder: !!item.folder
      }));
    } catch (error) {
      console.error('Failed to get files:', error);
      throw error;
    }
  }

  async getFolders(folderPath: string = ''): Promise<SharePointFolder[]> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      const siteId = await this.getSiteId();
      
      let apiPath = `/sites/${siteId}/drive/root/children`;
      if (folderPath) {
        apiPath = `/sites/${siteId}/drive/root:/${folderPath}:/children`;
      }

      const response = await this.graphClient
        .api(apiPath)
        .filter('folder ne null')
        .select('id,name,webUrl,folder,parentReference')
        .get();

      return response.value.map((item: any) => ({
        id: item.id,
        name: item.name,
        webUrl: item.webUrl,
        childCount: item.folder?.childCount || 0,
        parentPath: folderPath
      }));
    } catch (error) {
      console.error('Failed to get folders:', error);
      throw error;
    }
  }

  async downloadFile(fileId: string): Promise<Blob> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      const siteId = await this.getSiteId();
      const response = await this.graphClient
        .api(`/sites/${siteId}/drive/items/${fileId}/content`)
        .getStream();

      return response;
    } catch (error) {
      console.error('Failed to download file:', error);
      throw error;
    }
  }

  async searchFiles(query: string): Promise<SharePointFile[]> {
    if (!this.graphClient) {
      throw new Error('Not authenticated. Call authenticate() first.');
    }

    try {
      const siteId = await this.getSiteId();
      const response = await this.graphClient
        .api(`/sites/${siteId}/drive/search(q='${query}')`)
        .select('id,name,size,webUrl,lastModifiedDateTime,createdBy,file,@microsoft.graph.downloadUrl')
        .get();

      return response.value
        .filter((item: any) => item.file) // Only files, not folders
        .map((item: any) => ({
          id: item.id,
          name: item.name,
          size: item.size || 0,
          webUrl: item.webUrl,
          downloadUrl: item['@microsoft.graph.downloadUrl'] || '',
          lastModified: item.lastModifiedDateTime,
          createdBy: item.createdBy?.user?.displayName || 'Unknown',
          fileExtension: item.name.split('.').pop() || '',
          mimeType: item.file?.mimeType || '',
          folder: false
        }));
    } catch (error) {
      console.error('Failed to search files:', error);
      throw error;
    }
  }

  isAuthenticated(): boolean {
    return this.graphClient !== null;
  }

  async getCurrentUser(): Promise<{displayName: string, email: string} | null> {
    if (!this.graphClient) {
      return null;
    }

    try {
      const user = await this.graphClient.api('/me').select('displayName,mail,userPrincipalName').get();
      return {
        displayName: user.displayName || 'Unknown User',
        email: user.mail || user.userPrincipalName || 'No email'
      };
    } catch (error) {
      console.error('Failed to get current user:', error);
      return null;
    }
  }

  async signOut(): Promise<void> {
    try {
      if (this.msalInstance) {
        const accounts = this.msalInstance.getAllAccounts();
        if (accounts.length > 0) {
          await this.msalInstance.logoutPopup({
            account: accounts[0]
          });
        }
        this.graphClient = null;
      }
    } catch (error) {
      console.error('Sign out error:', error);
      // Force clear the authentication state even if logout fails
      this.graphClient = null;
    }
  }
}

export const sharePointService = new SharePointService();
