import { NextResponse } from 'next/server';
import { GoogleReviewsService } from '@/lib/services/googleReviews.service';

// Ensures fresh edge caching while allowing internal ISR fetch caching
export const revalidate = 86400; // 24 hours

export async function GET() {
  try {
    const data = await GoogleReviewsService.getFiveStarReviews();
    return NextResponse.json(data);
  } catch (error) {
    console.error('API /api/reviews error:', error);
    return NextResponse.json(
      { reviews: [], rating: 5, totalReviews: 0 },
      { status: 200 }
    );
  }
}
