import { useGetIdentity } from "@refinedev/core";
import { UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Shape returned by our authProvider.getIdentity (Supabase user + name = email)
type User = {
  name?: string;
  email?: string;
  avatar?: string;
};

export function UserAvatar() {
  const { data: user, isLoading: userIsLoading } = useGetIdentity<User>();

  if (userIsLoading || !user) {
    return <Skeleton className={cn("h-10", "w-10", "rounded-full")} />;
  }

  const name = user.name || user.email || "";
  const initial = name.charAt(0).toUpperCase();

  return (
    <Avatar className={cn("h-10", "w-10")}>
      {user.avatar && <AvatarImage src={user.avatar} alt={name} />}
      <AvatarFallback title={name}>
        {initial || <UserIcon className="h-5 w-5" />}
      </AvatarFallback>
    </Avatar>
  );
}

UserAvatar.displayName = "UserAvatar";
