import { Search, Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
export function AppHeader() {
  return <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 card-shadow">
      <div className="flex items-center gap-4">
        <SidebarTrigger />
        
        {/* Global Search */}
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input placeholder="Search documents, risks, workflows..." className="pl-10 bg-muted/50 border-muted-foreground/20 focus:border-primary" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Environment Badge */}
        

        {/* Notifications */}
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full text-xs"></span>
        </Button>

        {/* User Avatar */}
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <User className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <div className="text-sm font-medium">John Doe</div>
            <div className="text-xs text-muted-foreground">Legal Associate</div>
          </div>
        </div>
      </div>
    </header>;
}