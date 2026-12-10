import AnimeCardSkeleton from "@/components/AnimeCardSkeleton";

interface AnimeGridSkeletonProps {
    /** Number of skeleton cards to render. Defaults to 15 (3 rows of 5). */
    count?: number;
}

export default function AnimeGridSkeleton({ count = 15 }: AnimeGridSkeletonProps) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-5">
            {Array.from({ length: count }).map((_, i) => (
                <AnimeCardSkeleton key={i} />
            ))}
        </div>
    );
}
