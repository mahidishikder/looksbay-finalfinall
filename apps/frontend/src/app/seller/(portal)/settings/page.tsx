"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Input, Label, Textarea, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { sellerKeys } from "@/features/query-keys";
import { ErrorState, LoadingState } from "@/components/state-views";

interface SellerProfileData {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  website: string | null;
  portfolioUrl: string | null;
  payoutMethod: {
    type: "bank" | "payoneer" | "wise" | "bkash_nagad";
    accountLabel: string;
    accountDetailsMasked: string;
  } | null;
}

export default function SellerSettingsPage() {
  const queryClient = useQueryClient();
  const [displayNameDraft, setDisplayName] = useState<string | null>(null);
  const [handleDraft, setHandle] = useState<string | null>(null);
  const [bioDraft, setBio] = useState<string | null>(null);
  const [websiteDraft, setWebsite] = useState<string | null>(null);
  const [payoutTypeDraft, setPayoutType] = useState<"bank" | "payoneer" | "wise" | "bkash_nagad" | null>(null);
  const [accountLabelDraft, setAccountLabel] = useState<string | null>(null);
  const [accountDetails, setAccountDetails] = useState("");

  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: sellerKeys.profile(),
    queryFn: () => apiClient<SellerProfileData>("/api/v1/seller/profile"),
  });

  const displayName = displayNameDraft ?? profile?.displayName ?? "";
  const handle = handleDraft ?? profile?.handle ?? "";
  const bio = bioDraft ?? profile?.bio ?? "";
  const website = websiteDraft ?? profile?.website ?? "";
  const payoutType = payoutTypeDraft ?? profile?.payoutMethod?.type ?? "bank";
  const accountLabel = accountLabelDraft ?? profile?.payoutMethod?.accountLabel ?? "";

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient("/api/v1/seller/profile", {
        method: "PATCH",
        body: JSON.stringify({
          displayName,
          handle,
          bio,
          website: website || null,
          ...(accountLabel && accountDetails
            ? {
                payoutMethod: {
                  type: payoutType,
                  accountLabel,
                  accountDetails,
                },
              }
            : {}),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sellerKeys.profile() });
      setAccountDetails("");
      toast.success("Seller settings saved");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to save settings");
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError || !profile) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">Seller Settings</h1>

      <Card className="p-6 space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Studio / Display Name</Label>
              <Input
                id="s-name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-handle">Public Handle</Label>
              <Input
                id="s-handle"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="s-web">Website (https://)</Label>
            <Input
              id="s-web"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://studio.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="s-bio">Public Bio</Label>
            <Textarea id="s-bio" value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>

          <div className="border-t border-black/8 pt-5 space-y-4">
            <h2 className="text-base font-extrabold text-[#1d1d1f]">
              Encrypted Payout Method
            </h2>
            {profile.payoutMethod ? (
              <p className="text-xs text-[#59595e]">
                Current saved method: <strong>{profile.payoutMethod.type}</strong> —{" "}
                {profile.payoutMethod.accountLabel} ({profile.payoutMethod.accountDetailsMasked})
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-type">Method Type</Label>
                <select
                  id="p-type"
                  value={payoutType}
                  onChange={(e) =>
                    setPayoutType(
                      e.target.value as "bank" | "payoneer" | "wise" | "bkash_nagad"
                    )
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                >
                  <option value="bank">Bank Transfer</option>
                  <option value="payoneer">Payoneer</option>
                  <option value="wise">Wise</option>
                  <option value="bkash_nagad">bKash / Nagad</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-label">Account Holder / Label</Label>
                <Input
                  id="p-label"
                  value={accountLabel}
                  onChange={(e) => setAccountLabel(e.target.value)}
                  placeholder="Business Checking"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-details">
                New Account Details / IBAN / Email (encrypted before saving)
              </Label>
              <Input
                id="p-details"
                value={accountDetails}
                onChange={(e) => setAccountDetails(e.target.value)}
                placeholder="Leave blank to keep existing payout details"
              />
            </div>
          </div>

          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save Seller Settings"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
