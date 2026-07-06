import { useSessions } from "@/hooks/useSession";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Monitor } from "lucide-react";

function formatDate(dateString) {
  return new Date(dateString).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function SessionSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-16 rounded-md bg-muted" />
      ))}
    </div>
  );
}

export default function SessionsPage() {
  const { data: sessions, isLoading, isError } = useSessions();

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>Devices currently signed in to your account</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && <SessionSkeleton />}

          {isError && (
            <p className="text-sm text-destructive">
              Could not load sessions. Please try again later.
            </p>
          )}

          {!isLoading && !isError && sessions?.length === 0 && (
            <p className="text-sm text-muted-foreground">No active sessions found.</p>
          )}

          {!isLoading && !isError && sessions?.length > 0 && (
            <ul className="space-y-3">
              {sessions.map((session) => (
                <li
                  key={session._id}
                  className="flex items-start gap-3 rounded-md border p-3"
                >
                  <Monitor className="mt-0.5 h-5 w-5 text-muted-foreground" />
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium">
                      {session.userAgent || "Unknown device"}
                    </p>
                    <p className="text-xs text-muted-foreground">IP: {session.ip || "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">
                      Signed in: {formatDate(session.createdAt)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Expires: {formatDate(session.expiresAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}