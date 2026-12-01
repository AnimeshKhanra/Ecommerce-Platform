'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { getReviews } from '@/services/review.service';

import StarRating from './StarRating';
import ReviewForm from './ReviewForm';
import ReviewCard from './ReviewCard';

import type { ReviewResponse } from '@/types/review.types';
import { useAuthStore } from '@/store/auth.store';

interface ReviewSectionProps {
  productId: string;
}

// Reset component state when the product changes
export default function ReviewSection({
  productId,
}: ReviewSectionProps) {
  return (
    <ReviewSectionContent
      key={productId}
      productId={productId}
    />
  );
}

function ReviewSectionContent({
  productId,
}: ReviewSectionProps) {
  const [data, setData] =
    useState<ReviewResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // Track requests and prevent stale responses
  const requestIdRef = useRef({
    id: 0,
    active: false,
  });

  const user = useAuthStore(
    (state) => state.storeUser
  );

  // Refresh reviews after create, update, delete or retry
  const load = useCallback(async () => {
    const requestTracker = requestIdRef.current;

    if (!requestTracker.active) return;

    const requestId = ++requestTracker.id;

    try {
      setRefreshing(true);
      setError(null);

      const reviews = await getReviews(productId);

      if (
        !requestTracker.active ||
        requestId !== requestTracker.id
      ) {
        return;
      }

      setData(reviews);
    } catch (error: unknown) {
      if (
        !requestTracker.active ||
        requestId !== requestTracker.id
      ) {
        return;
      }

      console.error(
        'Failed to refresh reviews:',
        error
      );

      setError('Failed to load reviews');
    } finally {
      if (
        requestTracker.active &&
        requestId === requestTracker.id
      ) {
        setRefreshing(false);
      }
    }
  }, [productId]);

  // Initial review fetching
  useEffect(() => {
    const requestTracker = requestIdRef.current;

    requestTracker.active = true;

    const requestId = ++requestTracker.id;

    const fetchReviews = async () => {
      try {
        const reviews = await getReviews(productId);

        if (
          !requestTracker.active ||
          requestId !== requestTracker.id
        ) {
          return;
        }

        setData(reviews);
      } catch (error: unknown) {
        if (
          !requestTracker.active ||
          requestId !== requestTracker.id
        ) {
          return;
        }

        console.error(
          'Failed to load reviews:',
          error
        );

        setError('Failed to load reviews');
      } finally {
        if (
          requestTracker.active &&
          requestId === requestTracker.id
        ) {
          setLoading(false);
        }
      }
    };

    void fetchReviews();

    return () => {
      // Invalidate pending requests
      requestTracker.active = false;
      requestTracker.id++;
    };
  }, [productId]);

  // Initial loading skeleton
  if (loading) {
    return (
      <section className="mt-16">
        <h2 className="text-3xl font-bold mb-6">
          Reviews
        </h2>

        <div className="space-y-4">
          <div className="h-24 bg-slate-200 animate-pulse rounded-xl" />

          <div className="h-24 bg-slate-200 animate-pulse rounded-xl" />
        </div>
      </section>
    );
  }

  // Initial API failure or retry
  if (!data) {
    return (
      <section className="mt-16">
        <h2 className="text-3xl font-bold mb-6">
          Reviews
        </h2>

        <div className="border border-red-200 bg-red-50 rounded-xl p-5">
          <p
            role="alert"
            className="text-red-600"
          >
            {refreshing
              ? 'Loading reviews...'
              : error || 'Failed to load reviews'}
          </p>

          <button
            type="button"
            onClick={load}
            disabled={refreshing}
            className="mt-3 text-sm text-indigo-600 hover:underline disabled:opacity-50"
          >
            {refreshing ? 'Loading...' : 'Try again'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="mt-16"
      aria-busy={refreshing}
    >
      <h2 className="text-3xl font-bold mb-6">
        Reviews
      </h2>

      {/* Background refresh indicator */}
      {refreshing && (
        <p
          role="status"
          className="mb-4 text-sm text-gray-500"
        >
          Refreshing reviews...
        </p>
      )}

      {/* Refresh failure */}
      {error && (
        <div
          role="alert"
          className="mb-4 border border-red-200 bg-red-50 rounded-xl p-4"
        >
          <p className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={load}
            disabled={refreshing}
            className="mt-2 text-sm text-indigo-600 hover:underline disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}

      {/* Rating Summary */}
      <div className="mb-8">
        <div className="text-4xl font-bold">
          {data.avgRating.toFixed(1)}
        </div>

        <StarRating
          rating={Math.round(data.avgRating)}
        />

        <p className="text-gray-500">
          {data.totalReviews}{' '}
          {data.totalReviews === 1
            ? 'Review'
            : 'Reviews'}
        </p>
      </div>

      {/* Review Form */}
      {user ? (
        <ReviewForm
          productId={productId}
          refresh={load}
        />
      ) : (
        <div className="border rounded-xl p-5 mb-8">
          <p className="text-gray-600">
            Please login to write a review.
          </p>
        </div>
      )}

      {/* Reviews */}
      <div className="mt-8 space-y-4">
        {data.reviews.length === 0 ? (
          <div className="text-center py-10 border rounded-xl">
            <p className="text-gray-500">
              No reviews yet.
            </p>

            <p className="text-sm text-gray-400 mt-1">
              Be the first to review this product.
            </p>
          </div>
        ) : (
          data.reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              currentUserId={user?.id}
              refresh={load}
            />
          ))
        )}
      </div>
    </section>
  );
}
