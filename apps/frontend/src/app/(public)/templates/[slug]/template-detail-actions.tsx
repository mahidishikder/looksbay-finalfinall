"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, ExternalLink } from "lucide-react";
import { Button, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";
import { useAuth } from "@/app/shared/context/auth-context";

export function TemplateDetailActions({
  templateId,
  slug,
  demoUrl,
  priceLabel,
}: {
  templateId: string;
  slug: string;
  demoUrl: string | null;
  priceLabel: string;
}) {
  const router = useRouter();
  const { user, openAuth } = useAuth();
  const [wishlisted, setWishlisted] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/templates/${encodeURIComponent(slug)}/view`, {
      method: "POST",
    }).catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (!user) return;
    apiClient<{ template: { id: string } }[]>("/api/v1/me/wishlist?pageSize=100")
      .then((items) => {
        setWishlisted(items.some((item) => item.template.id === templateId));
      })
      .catch(() => {});
  }, [user, templateId]);

  const handleToggleWishlist = async () => {
    if (!user) {
      openAuth("login");
      return;
    }
    setToggling(true);
    try {
      if (wishlisted) {
        await apiClient(`/api/v1/me/wishlist/${encodeURIComponent(templateId)}`, {
          method: "DELETE",
        });
        setWishlisted(false);
        toast.success("Removed from wishlist");
      } else {
        await apiClient(`/api/v1/me/wishlist/${encodeURIComponent(templateId)}`, {
          method: "PUT",
        });
        setWishlisted(true);
        toast.success("Saved to wishlist");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update wishlist");
    } finally {
      setToggling(false);
    }
  };

  const handleBuy = () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/checkout/${slug}`)}`);
      return;
    }
    router.push(`/checkout/${slug}`);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button type="button" size="lg" className="flex-1" onClick={handleBuy}>
        <ShoppingBag size={16} />
        Buy Now ({priceLabel})
      </Button>

      {demoUrl ? (
        <a
          href={demoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-5 text-sm font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
        >
          Live Demo
          <ExternalLink size={15} />
        </a>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={toggling}
        onClick={handleToggleWishlist}
        aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart
          size={17}
          className={wishlisted ? "fill-red-500 text-red-500" : "text-[#1d1d1f]"}
        />
      </Button>
    </div>
  );
}
