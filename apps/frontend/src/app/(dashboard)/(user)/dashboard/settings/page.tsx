"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Input, Label, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { buyerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";
import { StatusBadge } from "@/components/status-badge";

interface MeProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  sellerProfile: { id: string; handle: string; status: string } | null;
}

interface SessionRecord {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  expiresAt: string | Date;
}

export default function BuyerSettingsPage() {
  const queryClient = useQueryClient();
  const [nameDraft, setName] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  const { data: me, isLoading, isError, error, refetch } = useQuery({
    queryKey: buyerKeys.me(),
    queryFn: () => apiClient<MeProfile>("/api/v1/me"),
  });

  const name = nameDraft ?? me?.name ?? "";

  useEffect(() => {
    authClient
      .listSessions()
      .then((res) => {
        if (res.data) setSessions(res.data as SessionRecord[]);
      })
      .catch(() => {});
  }, []);

  const profileMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/me", {
        method: "PATCH",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: buyerKeys.me() });
      toast.success("Profile updated");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update profile");
    },
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: false,
    });
    if (res.error) {
      toast.error(res.error.message || "Password change failed");
    } else {
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated");
    }
  };

  if (isLoading) return <LoadingState />;
  if (isError || !me) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Account Settings</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Profile Information</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="me-name">Display Name</Label>
              <Input
                id="me-name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email Address</Label>
              <div className="flex items-center justify-between rounded-xl bg-[#f5f5f7] px-3.5 py-2.5 text-sm">
                <span>{me.email}</span>
                <StatusBadge status={me.emailVerified ? "APPROVED" : "PENDING"} />
              </div>
            </div>
            <Button type="submit" disabled={profileMutation.isPending}>
              Save Profile
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Change Password</h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="curr-pw">Current Password</Label>
              <Input
                id="curr-pw"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-pw">New Password</Label>
              <Input
                id="new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline">
              Update Password
            </Button>
          </form>
        </Card>
      </div>

      <Card className="p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-[#1d1d1f]">Creator / Seller Status</h2>
          <p className="text-sm text-[#59595e]">
            {me.sellerProfile
              ? `Seller handle @${me.sellerProfile.handle} — status: ${me.sellerProfile.status}`
              : "Want to sell your Squarespace, Next.js, or WordPress templates on Looksbay?"}
          </p>
        </div>
        <Link href={me.sellerProfile?.status === "APPROVED" ? "/seller" : "/seller/apply"}>
          <Button>
            {me.sellerProfile?.status === "APPROVED" ? "Open Seller Panel" : "Apply as Seller"}
          </Button>
        </Link>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">Active Sessions</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-[#59595e]">Only your current session is active.</p>
        ) : (
          <div className="divide-y divide-black/6">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <p className="font-semibold text-[#1d1d1f]">
                    {s.userAgent || "Browser Session"}
                  </p>
                  <p className="text-[#59595e]">
                    IP: {s.ipAddress || "localhost"} · Expires{" "}
                    {new Date(s.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600"
                  onClick={async () => {
                    await authClient.revokeSession({ token: s.token });
                    setSessions((prev) => prev.filter((item) => item.id !== s.id));
                    toast.success("Session revoked");
                  }}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
