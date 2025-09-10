import { useState, useEffect } from "react";
import { 
  Folder, 
  File, 
  Download, 
  Search, 
  ChevronRight, 
  Home, 
  Loader2, 
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Cloud,
  Clock,
  LogOut,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sharePointService, SharePointFile, SharePointFolder } from "@/services/sharePointService";

interface SharePointBrowserProps {
  onFilesSelected?: (files: SharePointFile[]) => void;
}

export default function SharePointBrowser({ onFilesSelected }: SharePointBrowserProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [files, setFiles] = useState<SharePointFile[]>([]);
  const [folders, setFolders] = useState<SharePointFolder[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [pathBreadcrumbs, setPathBreadcrumbs] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingFolder, setIsLoadingFolder] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{displayName: string, email: string} | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  useEffect(() => {
    const initializeAuthState = async () => {
      try {
        // Initialize the service first to handle any pending redirects
        await sharePointService.initialize();
        
        const isAuth = sharePointService.isAuthenticated();
        setIsAuthenticated(isAuth);
        
        if (isAuth) {
          // Load current user info if already authenticated
          try {
            const user = await sharePointService.getCurrentUser();
            setCurrentUser(user);
            await loadItems('');
          } catch (error) {
            console.error('Failed to load user info or files:', error);
            // If there's an error, the user might need to re-authenticate
            setIsAuthenticated(false);
            setError('Session expired. Please reconnect to SharePoint.');
          }
        }
      } catch (error) {
        console.error('Failed to initialize authentication state:', error);
        setError('Failed to initialize SharePoint connection.');
      }
    };

    initializeAuthState();
  }, []);

  const authenticate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const success = await sharePointService.authenticate();
      if (success) {
        setIsAuthenticated(true);
        // Load current user info
        const user = await sharePointService.getCurrentUser();
        setCurrentUser(user);
        await loadItems('');
      } else {
        setError('Authentication failed. Please try again.');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      setError('Failed to authenticate with SharePoint. Please check your permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  const disconnect = async () => {
    setIsDisconnecting(true);
    setError(null);
    try {
      await sharePointService.signOut();
      setIsAuthenticated(false);
      setCurrentUser(null);
      setFiles([]);
      setFolders([]);
      setCurrentPath('');
      setPathBreadcrumbs([]);
      setSelectedFiles(new Set());
      setSearchQuery('');
    } catch (error) {
      console.error('Disconnect error:', error);
      setError('Failed to disconnect. You may need to clear your browser cache.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const loadItems = async (folderPath: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [fileList, folderList] = await Promise.all([
        sharePointService.getFiles(folderPath),
        sharePointService.getFolders(folderPath)
      ]);
      
      setFiles(fileList.filter(file => !file.folder));
      setFolders(folderList);
      setCurrentPath(folderPath);
      setPathBreadcrumbs(folderPath ? folderPath.split('/').filter(Boolean) : []);
      setSelectedFiles(new Set());
    } catch (error) {
      console.error('Error loading items:', error);
      setError('Failed to load SharePoint content. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const navigateToFolder = (folderName: string) => {
    const newPath = currentPath ? `${currentPath}/${folderName}` : folderName;
    loadItems(newPath);
  };

  const navigateToBreadcrumb = (index: number) => {
    if (index === -1) {
      loadItems('');
    } else {
      const newPath = pathBreadcrumbs.slice(0, index + 1).join('/');
      loadItems(newPath);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setError(null);
    try {
      const searchResults = await sharePointService.searchFiles(searchQuery);
      setFiles(searchResults);
      setFolders([]); // Clear folders when searching
      setCurrentPath(`Search results for "${searchQuery}"`);
      setPathBreadcrumbs([]);
    } catch (error) {
      console.error('Search error:', error);
      setError('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const toggleFileSelection = (fileId: string) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(fileId)) {
      newSelection.delete(fileId);
    } else {
      newSelection.add(fileId);
    }
    setSelectedFiles(newSelection);

    // Notify parent component of selected files
    if (onFilesSelected) {
      const selectedFileObjects = files.filter(file => newSelection.has(file.id));
      onFilesSelected(selectedFileObjects);
    }
  };

  const selectAllFiles = () => {
    const newSelection = selectedFiles.size === files.length ? new Set<string>() : new Set(files.map(f => f.id));
    setSelectedFiles(newSelection);

    if (onFilesSelected) {
      const selectedFileObjects = files.filter(file => newSelection.has(file.id));
      onFilesSelected(selectedFileObjects);
    }
  };

  const addFolderFiles = async (folderName: string) => {
    setIsLoadingFolder(folderName);
    try {
      const folderPath = currentPath ? `${currentPath}/${folderName}` : folderName;
      const folderFiles = await sharePointService.getFiles(folderPath);
      
      if (onFilesSelected && folderFiles.length > 0) {
        onFilesSelected(folderFiles);
      }
    } catch (error) {
      console.error('Failed to load folder files:', error);
      setError(`Failed to load files from folder: ${folderName}`);
    } finally {
      setIsLoadingFolder(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    const iconProps = { className: "h-4 w-4" };
    
    switch (extension) {
      case 'pdf':
        return <File {...iconProps} className="h-4 w-4 text-red-500" />;
      case 'doc':
      case 'docx':
        return <File {...iconProps} className="h-4 w-4 text-blue-500" />;
      case 'xls':
      case 'xlsx':
        return <File {...iconProps} className="h-4 w-4 text-green-500" />;
      case 'ppt':
      case 'pptx':
        return <File {...iconProps} className="h-4 w-4 text-orange-500" />;
      default:
        return <File {...iconProps} />;
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="card-shadow">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            SharePoint Integration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-8">
            <Cloud className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {currentUser ? 'Reconnect to SharePoint' : 'Connect to SharePoint'}
            </h3>
            <p className="text-muted-foreground mb-6">
              {currentUser 
                ? 'Connect with the same or a different SharePoint account to access documents from EdgeConnex'
                : 'Access documents from your SharePoint site: EdgeConnex'
              }
            </p>
            {error && (
              <div className="flex items-center gap-2 text-destructive bg-destructive/10 p-3 rounded-md mb-4">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}
            <Button 
              onClick={authenticate} 
              disabled={isLoading}
              className="w-full max-w-xs"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Cloud className="h-4 w-4 mr-2" />
                  Connect to SharePoint
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-shadow">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cloud className="h-5 w-5" />
          SharePoint Documents
          <div className="ml-auto flex items-center gap-2">
            {currentUser && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-3 w-3" />
                <span>{currentUser.displayName}</span>
                <span className="text-xs">({currentUser.email})</span>
              </div>
            )}
            <Badge variant="outline">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Connected
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={disconnect}
              disabled={isDisconnecting}
              className="h-8 px-2"
              title="Disconnect from SharePoint"
            >
              {isDisconnecting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <LogOut className="h-3 w-3" />
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-10"
            />
          </div>
          <Button 
            onClick={handleSearch} 
            disabled={isSearching || !searchQuery.trim()}
            variant="outline"
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
          <Button 
            onClick={() => loadItems(currentPath)} 
            variant="outline"
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigateToBreadcrumb(-1)}
            className="h-auto p-1"
          >
            <Home className="h-4 w-4" />
          </Button>
          {pathBreadcrumbs.map((crumb, index) => (
            <div key={index} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateToBreadcrumb(index)}
                className="h-auto p-1 text-muted-foreground hover:text-foreground"
              >
                {crumb}
              </Button>
            </div>
          ))}
          {currentPath.startsWith('Search results') && (
            <div className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              <span className="text-sm font-medium">{currentPath}</span>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 text-destructive bg-destructive/10 p-3 rounded-md">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Loading...</span>
          </div>
        )}

        {/* File and Folder Browser */}
        {!isLoading && (
          <div className="space-y-4">
            {/* Folders */}
            {folders.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">Folders</h4>
                <div className="grid gap-2">
                  {folders.map((folder) => (
                    <div key={folder.id} className="flex items-center gap-2 p-3 border rounded-lg">
                      <Button
                        variant="ghost"
                        className="flex-1 justify-start h-auto p-0"
                        onClick={() => navigateToFolder(folder.name)}
                      >
                        <Folder className="h-4 w-4 mr-2 text-blue-500" />
                        <span>{folder.name}</span>
                        {folder.childCount > 0 && (
                          <Badge variant="secondary" className="ml-auto">
                            {folder.childCount}
                          </Badge>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addFolderFiles(folder.name)}
                        disabled={isLoadingFolder === folder.name}
                        title="Add all files from this folder to processing queue"
                      >
                        {isLoadingFolder === folder.name ? (
                          <Clock className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Files */}
            {files.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground">Files</h4>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="select-all"
                      checked={selectedFiles.size === files.length && files.length > 0}
                      onCheckedChange={selectAllFiles}
                    />
                    <label htmlFor="select-all" className="text-sm">
                      Select All ({selectedFiles.size} selected)
                    </label>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8"></TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Modified</TableHead>
                      <TableHead>Modified By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {files.map((file) => (
                      <TableRow key={file.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedFiles.has(file.id)}
                            onCheckedChange={() => toggleFileSelection(file.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getFileIcon(file.name)}
                            <span className="font-medium">{file.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{formatFileSize(file.size)}</TableCell>
                        <TableCell>{formatDate(file.lastModified)}</TableCell>
                        <TableCell>{file.createdBy}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Empty State */}
            {!isLoading && files.length === 0 && folders.length === 0 && (
              <div className="text-center py-8">
                <File className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {currentPath.startsWith('Search results') 
                    ? 'No files found matching your search.'
                    : 'This folder is empty.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Selected Files Summary */}
        {selectedFiles.size > 0 && (
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {selectedFiles.size} file{selectedFiles.size !== 1 ? 's' : ''} selected
              </span>
              <Button size="sm" variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Import Selected
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
