/**
 * Utility functions for formatting numbers, text, and dates.
 */

/**
 * Format a number into a clean, compact representation:
 * - 110,424 -> "110k"
 * - 1,200,000 -> "1.2M"
 * - 15,200 -> "15k"
 * - 1,500 -> "1.5k"
 * - 850 -> "850"
 *
 * Ensures values like 110,424 are shortened to "110k" to prevent cluttering anime cards.
 */
export function formatCompactNumber(num: number | null | undefined): string {
    if (typeof num !== "number" || isNaN(num) || num <= 0) return "";

    if (num >= 999_500) {
        const millions = num / 1_000_000;
        return (millions >= 10 ? Math.round(millions) : millions.toFixed(1).replace(/\.0$/, "")) + "M";
    }

    if (num >= 10_000) {
        return `${Math.round(num / 1_000)}k`;
    }

    if (num >= 1_000) {
        const thousands = (num / 1_000).toFixed(1).replace(/\.0$/, "");
        return `${thousands}k`;
    }

    return String(num);
}
