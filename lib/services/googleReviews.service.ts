export interface GoogleReviewItem {
  id: string;
  name: string;
  role: string;
  company: string;
  photo: string;
  rating: number;
  date: string;
  service: string;
  review: string;
  verified: boolean;
}

export interface GoogleReviewsResponse {
  reviews: GoogleReviewItem[];
  rating: number;
  totalReviews: number;
}

export class GoogleReviewsService {
  private static placeId = (process.env.GOOGLE_PLACE_ID || 'ChIJ45jwpGiTcoMRB_woRYvLm88').trim();
  private static apiKey = (process.env.SERPAPI_API_KEY || '').trim();

  /**
   * Fetches only 5-star Google Business reviews using SerpApi.
   * Completely bypasses Google Cloud Console, billing, cards, and ₹1000 holds.
   * Cached for 24 hours (86400s) via Next.js ISR (only ~30 requests/month out of 100 free requests).
   */
  public static async getFiveStarReviews(): Promise<GoogleReviewsResponse> {
    const apiKey = this.apiKey;
    const placeId = this.placeId;

    // If API key is not yet configured, cleanly return blank (zero console errors)
    if (!apiKey) {
      return {
        reviews: [],
        rating: 5.0,
        totalReviews: 0,
      };
    }

    try {
      const url = `https://serpapi.com/search.json?engine=google_maps_reviews&place_id=${encodeURIComponent(
        placeId
      )}&sort_by=ratingHigh&hl=en&api_key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(url, {
        next: { revalidate: 86400 }, // 24-hour cache
      });

      if (!res.ok) {
        return { reviews: [], rating: 5.0, totalReviews: 0 };
      }

      const data = await res.json();
      const rawReviews: any[] = data.reviews || [];
      const avgRating = Number(data.place_info?.rating) || 5.0;
      const totalReviews = Number(data.place_info?.reviews) || rawReviews.length;

      // Filter strictly for 5-star reviews with text
      const fiveStarReviews = rawReviews
        .filter((r) => Number(r.rating) === 5 && (r.snippet || r.extracted_snippet?.original))
        .map((r, idx): GoogleReviewItem => ({
          id: `serp-${idx}-${encodeURIComponent(r.user?.name || 'user')}`,
          name: r.user?.name || 'Google Reviewer',
          role: 'Verified Client',
          company: 'Google Review',
          photo: r.user?.thumbnail || '',
          rating: 5,
          date: r.date || 'Recently',
          service: 'Client Review',
          review: (r.snippet || r.extracted_snippet?.original || '').trim(),
          verified: true,
        }));

      return {
        reviews: fiveStarReviews,
        rating: avgRating,
        totalReviews,
      };
    } catch {
      // Clean fallback: leaves section blank without breaking or polluting logs
      return {
        reviews: [],
        rating: 5.0,
        totalReviews: 0,
      };
    }
  }
}
